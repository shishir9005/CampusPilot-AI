"""WebRTC audio call signaling REST views (works with standard runserver)."""
import json

from django.db.models import Q
from django.utils import timezone
from rest_framework import status, views
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import User

from .models import CallIceCandidate, CallSession, SupportMessage


def _fmt_dur(sec: int) -> str:
    sec = max(0, int(sec or 0))
    return f"{sec // 60:02d}:{sec % 60:02d}"


def _serialize_call(call: CallSession, viewer):
    peer_user = call.callee if viewer.pk == call.caller_id else call.caller
    if not peer_user:
        peer_name = "Instant Support" if not call.caller_is_staff else (call.student.full_name or call.student.username)
        peer_avatar = ""
    else:
        peer_name = peer_user.full_name or peer_user.username
        peer_avatar = peer_user.avatar_url or ""
    if viewer.pk == call.caller_id and not call.caller_is_staff and not call.callee:
        peer_name = "International Office Helpline"

    candidates = [
        json.loads(c.candidate) if c.candidate.startswith("{") else c.candidate
        for c in call.ice_candidates.exclude(sender_id=viewer.pk).order_by("id")
    ]
    return {
        "id": call.id,
        "student_id": call.student_id,
        "caller_id": call.caller_id,
        "caller_name": call.caller.full_name or call.caller.username,
        "caller_avatar": call.caller.avatar_url or "",
        "caller_is_staff": call.caller_is_staff,
        "callee_id": call.callee_id,
        "peer_name": peer_name,
        "peer_avatar": peer_avatar,
        "status": call.status,
        "sdp_offer": call.sdp_offer,
        "sdp_answer": call.sdp_answer,
        "duration_seconds": call.duration_seconds,
        "started_at": call.started_at.isoformat(),
        "answered_at": call.answered_at.isoformat() if call.answered_at else None,
        "ended_at": call.ended_at.isoformat() if call.ended_at else None,
        "remote_candidates": candidates,
    }


def _user_can_access_call(user, call: CallSession) -> bool:
    if user.pk == call.student_id or user.pk == call.caller_id or user.pk == call.callee_id:
        return True
    return bool(getattr(user, "is_admin_role", False))


def _log_call_to_chat(call: CallSession):
    if call.logged_to_chat:
        return
    if call.status == CallSession.Status.MISSED:
        label = "Missed audio call"
        dur = 0
    elif call.status == CallSession.Status.DECLINED:
        label = "Declined audio call"
        dur = 0
    else:
        dur = call.duration_seconds
        label = f"Audio call • {_fmt_dur(dur)}" if dur > 0 else "Audio call ended"

    SupportMessage.objects.create(
        student=call.student,
        sender=call.caller,
        is_from_staff=call.caller_is_staff,
        message_type=SupportMessage.MessageType.CALL,
        body=label,
        voice_duration=dur,
        is_read=False,
    )
    call.logged_to_chat = True
    call.save(update_fields=["logged_to_chat"])


class CallStartView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        is_admin = bool(getattr(user, "is_admin_role", False))
        sdp_offer = str(request.data.get("sdp_offer", "")).strip()
        if not sdp_offer:
            return Response(
                {"error": {"sdp_offer": ["WebRTC SDP offer is required."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if is_admin:
            target_student_id = request.data.get("target_student_id")
            student = User.objects.filter(pk=target_student_id).first()
            if not student:
                return Response(
                    {"error": {"target_student_id": ["Valid student is required."]}},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            callee = student
        else:
            student = user
            callee = None

        # Mark any stale ringing calls for this student as missed
        CallSession.objects.filter(
            student=student, status=CallSession.Status.RINGING
        ).update(status=CallSession.Status.MISSED, ended_at=timezone.now())

        call = CallSession.objects.create(
            student=student,
            caller=user,
            callee=callee,
            caller_is_staff=is_admin,
            status=CallSession.Status.RINGING,
            sdp_offer=sdp_offer,
        )
        return Response(_serialize_call(call, user), status=status.HTTP_201_CREATED)


class CallActivePollView(views.APIView):
    """Return any incoming ringing call relevant to request.user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        is_admin = bool(getattr(user, "is_admin_role", False))
        cutoff = timezone.now() - timezone.timedelta(seconds=60)
        # Expire stale ringing calls
        stale = CallSession.objects.filter(status=CallSession.Status.RINGING, started_at__lt=cutoff)
        for s in stale:
            s.status = CallSession.Status.MISSED
            s.ended_at = timezone.now()
            s.save(update_fields=["status", "ended_at"])
            _log_call_to_chat(s)

        if is_admin:
            incoming = (
                CallSession.objects.select_related("student", "caller", "callee")
                .filter(status=CallSession.Status.RINGING, caller_is_staff=False)
                .exclude(caller_id=user.pk)
                .order_by("-started_at")
                .first()
            )
        else:
            incoming = (
                CallSession.objects.select_related("student", "caller", "callee")
                .filter(
                    status=CallSession.Status.RINGING,
                    student_id=user.pk,
                    caller_is_staff=True,
                )
                .exclude(caller_id=user.pk)
                .order_by("-started_at")
                .first()
            )

        return Response(
            {"incoming_call": _serialize_call(incoming, user) if incoming else None}
        )


class CallDetailView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        call = CallSession.objects.select_related("student", "caller", "callee").filter(pk=pk).first()
        if not call or not _user_can_access_call(request.user, call):
            return Response({"error": {"detail": "Call not found."}}, status=status.HTTP_404_NOT_FOUND)
        return Response(_serialize_call(call, request.user))


class CallAnswerView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        call = CallSession.objects.select_related("student", "caller", "callee").filter(pk=pk).first()
        if not call or not _user_can_access_call(request.user, call):
            return Response({"error": {"detail": "Call not found."}}, status=status.HTTP_404_NOT_FOUND)
        sdp_answer = str(request.data.get("sdp_answer", "")).strip()
        if not sdp_answer:
            return Response(
                {"error": {"sdp_answer": ["WebRTC SDP answer is required."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if call.status != CallSession.Status.RINGING:
            return Response(
                {"error": {"detail": f"Call is already {call.status}."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        call.callee = request.user
        call.sdp_answer = sdp_answer
        call.status = CallSession.Status.ACCEPTED
        call.answered_at = timezone.now()
        call.save(update_fields=["callee", "sdp_answer", "status", "answered_at", "updated_at"])
        return Response(_serialize_call(call, request.user))


class CallIceCandidateView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        call = CallSession.objects.filter(pk=pk).first()
        if not call or not _user_can_access_call(request.user, call):
            return Response({"error": {"detail": "Call not found."}}, status=status.HTTP_404_NOT_FOUND)
        raw = request.data.get("candidate")
        if raw is None:
            return Response({"error": {"candidate": ["Candidate is required."]}}, status=status.HTTP_400_BAD_REQUEST)
        text = json.dumps(raw) if not isinstance(raw, str) else raw
        CallIceCandidate.objects.create(call=call, sender=request.user, candidate=text)
        return Response({"ok": True}, status=status.HTTP_201_CREATED)


class CallEndView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        call = CallSession.objects.select_related("student", "caller", "callee").filter(pk=pk).first()
        if not call or not _user_can_access_call(request.user, call):
            return Response({"error": {"detail": "Call not found."}}, status=status.HTTP_404_NOT_FOUND)

        requested_status = str(request.data.get("status", "ended")).strip().lower()
        if requested_status not in ("declined", "missed", "busy", "ended"):
            requested_status = "ended"

        if call.status not in CallSession.TERMINAL_STATUSES:
            now = timezone.now()
            call.status = requested_status
            call.ended_at = now
            if call.answered_at and requested_status == "ended":
                call.duration_seconds = max(0, int((now - call.answered_at).total_seconds()))
            else:
                try:
                    call.duration_seconds = max(0, int(request.data.get("duration_seconds") or 0))
                except (ValueError, TypeError):
                    call.duration_seconds = 0
            call.save(update_fields=["status", "ended_at", "duration_seconds", "updated_at"])
            _log_call_to_chat(call)

        return Response(_serialize_call(call, request.user))
