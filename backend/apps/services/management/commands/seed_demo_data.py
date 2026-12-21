import os

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import User
from apps.announcements.models import Announcement
from apps.knowledge_base.models import FAQ, KnowledgeArticle, PlatformSetting
from apps.notifications.models import Notification
from apps.requests.models import RequestComment, RequestStatusLog, ServiceRequest
from apps.services.models import Service, ServiceCategory

CATEGORIES_DATA = [
    ("Visa & Residence Permit", "visa-residence-permit", "shield", "Visa extensions, residence permit renewals, and Exit-Entry Administration procedures."),
    ("Housing & PSB Registration", "housing-psb-registration", "home", "On-campus dormitory support and mandatory 24-hour PSB off-campus accommodation registration."),
    ("Banking & Mobile Payments", "banking-mobile-payments", "credit-card", "UnionPay bank account setup, Alipay, and WeChat Pay identity verification & binding."),
    ("Healthcare & Insurance", "healthcare-insurance", "heart-pulse", "Campus clinic visits, international hospital navigation, and comprehensive medical insurance."),
    ("SIM Cards & Campus Network", "sim-campus-network", "wifi", "China Mobile, Unicom, Telecom SIM registration and university Wi-Fi / VPN guidance."),
    ("Transit & High-Speed Rail", "transit-high-speed-rail", "train", "City metro cards, campus shuttles, and Railway 12306 ticket booking with passports."),
    ("Academic & Registration Affairs", "academic-registration", "graduation-cap", "Course registration, enrollment letters, transcripts, and academic advisor scheduling."),
    ("HSK & Language Support", "hsk-language-support", "languages", "HSK exam preparation, peer language tutoring, and certified document translation."),
    ("Daily Life & Dining", "daily-life-dining", "utensils", "Halal & international dining halls, parcel pickup stations, and campus logistics."),
    ("Emergency & Legal Assistance", "emergency-legal-assistance", "alert-triangle", "24/7 campus security, emergency hotlines, consular contacts, and legal orientation."),
]

SERVICES_DATA = [
    (
        "visa-residence-permit",
        "Student Residence Permit Renewal (X1/X2)",
        "Step-by-step renewal support for your China student residence permit prior to expiration.",
        "Prepare renewal documents at least 30 days before your current permit expires. Our International Students Office reviews your passport, JW202/JW201 form, enrollment certificate, and valid accommodation registration slip before issuing the university visa support letter.",
        "All enrolled full-time international students holding an X1 visa or active residence permit.",
        "Passport original & copies, Accommodation Registration Slip, JW202/JW201 Form, Physical Exam Record (if required), 2-inch white-background photo.",
        "International Building, Room 204",
        "visa@campus-issp.edu.cn",
        "+86 10-6275-0101",
        "Mon–Fri, 08:30–11:30 & 14:00–17:00",
        "5–7 working days (university letter), 7–15 working days (PSB)",
        "https://www.nia.gov.cn",
        True,
    ),
    (
        "housing-psb-registration",
        "24-Hour Off-Campus PSB Registration Guide",
        "Assistance with mandatory temporary residence registration at your local police station.",
        "Under Chinese law, international students staying off-campus must register their residence with the local Public Security Bureau (PSB) within 24 hours of arrival, moving apartments, or renewing a passport.",
        "International students residing outside university dormitories.",
        "Passport, Rental Contract, Landlord ID Copy, Property Ownership Certificate.",
        "International Building, Room 108",
        "housing@campus-issp.edu.cn",
        "+86 10-6275-0102",
        "Mon–Fri, 09:00–17:00",
        "Same day online/counter guidance",
        "",
        True,
    ),
    (
        "banking-mobile-payments",
        "UnionPay Bank Card & Alipay / WeChat Pay Setup",
        "Open a local debit card and bind it seamlessly to Alipay and WeChat Pay.",
        "We organize weekly campus banking desk sessions with ICBC and Bank of China, plus verified walkthroughs for binding passport-backed UnionPay cards to Alipay and WeChat Pay.",
        "New and returning international students with valid passport and Chinese SIM number.",
        "Passport, Admission Notice / Student ID, Registered Chinese Mobile Number.",
        "Student Center, 1st Floor Service Hall",
        "finance@campus-issp.edu.cn",
        "+86 10-6275-0103",
        "Tue & Thu, 13:30–16:30",
        "1–2 hours at branch",
        "",
        True,
    ),
    (
        "healthcare-insurance",
        "Comprehensive Medical Insurance & Claims",
        "Enrollment verification and reimbursement guidance for PingAn international student insurance.",
        "Check coverage policies for outpatient and inpatient care at public Grade-A hospitals, request an insurance confirmation letter, and submit scanned receipts for claim review.",
        "All degree and exchange students enrolled in university medical insurance.",
        "Passport, Hospital Receipt, Diagnosis Certificate, Prescription, Chinese Bank Card.",
        "University Hospital, International Desk B102",
        "health@campus-issp.edu.cn",
        "+86 10-6275-0104",
        "Mon–Fri, 08:30–12:00 & 13:30–17:00",
        "7–14 working days for claims",
        "",
        False,
    ),
    (
        "sim-campus-network",
        "Campus SIM Card & Eduroam Wi-Fi Activation",
        "Real-name SIM registration with China Mobile/Unicom/Telecom and campus internet onboarding.",
        "Verify your passport at the authorized campus telecom booth to activate 5G student packages and connect your devices to campus Wi-Fi, Eduroam, and library remote access.",
        "All registered students with a valid campus ID or admission notice.",
        "Original Passport, Student Card / Admission Letter.",
        "North Gate Telecom Kiosk & IT Desk 3F",
        "it-help@campus-issp.edu.cn",
        "+86 10-6275-0105",
        "Daily, 09:00–19:00",
        "15–30 minutes",
        "",
        False,
    ),
    (
        "transit-high-speed-rail",
        "Metro Transit Card & Railway 12306 Passport Binding",
        "Set up city NFC transit passes and verify your passport for China high-speed rail.",
        "Guidance for adding the city transit card to Alipay/WeChat, verifying foreign passports on the official Railway 12306 app, and purchasing student-discounted rail tickets.",
        "Open to all international students.",
        "Valid Passport, Chinese phone number for 12306 SMS verification.",
        "Student Center Information Counter",
        "life@campus-issp.edu.cn",
        "+86 10-6275-0106",
        "Mon–Fri, 09:00–17:00",
        "Instant self-service with desk support",
        "https://www.12306.cn",
        False,
    ),
    (
        "academic-registration",
        "Official Enrollment Certificate & Transcripts",
        "Request stamped enrollment proof, GPA transcripts, or academic standing letters.",
        "Submit an online request for bilingual (English/Chinese) stamped enrollment certificates needed for banks, embassies, scholarships, or graduate applications.",
        "Currently enrolled or recently graduated students.",
        "Student ID Number, Purpose of Certificate.",
        "Administration Building, Room 312",
        "academics@campus-issp.edu.cn",
        "+86 10-6275-0107",
        "Mon–Fri, 08:30–11:30 & 14:00–16:30",
        "2–3 working days",
        "",
        True,
    ),
    (
        "hsk-language-support",
        "HSK Tutoring & Certified Translation Desk",
        "Join weekly Mandarin practice groups and request certified academic translations.",
        "Access free peer-led HSK 3–6 study circles, mock speaking tests, and university-endorsed translation services for academic certificates and housing notices.",
        "All international students studying Mandarin or preparing for HSK.",
        "Student Card; source documents for translation.",
        "Humanities Hall, Room 405",
        "hsk@campus-issp.edu.cn",
        "+86 10-6275-0108",
        "Mon, Wed, Fri, 14:00–18:00",
        "3–5 working days for translations",
        "",
        False,
    ),
    (
        "daily-life-dining",
        "Halal Dining Halls & Parcel Station Directory",
        "Locate halal/international cafeterias, campus convenience stores, and Cainiao lockers.",
        "Comprehensive campus map and guidance covering halal canteens, vegetarian counters, meal card top-ups, and picking up Taobao/JD parcels using pickup codes.",
        "All campus residents and visiting scholars.",
        "Campus Card for dining; SMS pickup code for parcels.",
        "East Campus Dining Complex, Level 1",
        "dining@campus-issp.edu.cn",
        "+86 10-6275-0109",
        "Daily, 07:00–21:30",
        "Immediate",
        "",
        False,
    ),
    (
        "emergency-legal-assistance",
        "24/7 Campus Emergency & Consular Support",
        "Immediate response contacts for medical emergencies, lost passports, and legal aid.",
        "Save essential China emergency numbers (110 Police, 120 Ambulance, 119 Fire), 24/7 Campus Security Desk (+86 10-6275-9999), and guidance on reporting lost passports.",
        "All international students and visiting faculty.",
        "None required for emergencies.",
        "South Gate Security Command Center",
        "emergency@campus-issp.edu.cn",
        "+86 10-6275-9999",
        "24 hours / 7 days",
        "Immediate response",
        "",
        True,
    ),
]


class Command(BaseCommand):
    help = "Idempotently seed realistic China-specific demo data for the platform."

    def handle(self, *args, **options):
        admin_user = User.objects.filter(role=User.Role.ADMIN).first()

        # 1. Categories
        cat_map = {}
        for idx, (name, slug, icon, desc) in enumerate(CATEGORIES_DATA, start=1):
            cat, _ = ServiceCategory.objects.get_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "icon": icon,
                    "description": desc,
                    "sort_order": idx,
                    "is_active": True,
                },
            )
            cat_map[slug] = cat

        # 2. Services
        for (
            cat_slug,
            title,
            summary,
            desc,
            elig,
            docs,
            office,
            email,
            phone,
            hours,
            proc,
            ext_url,
            featured,
        ) in SERVICES_DATA:
            Service.objects.get_or_create(
                title=title,
                defaults={
                    "category": cat_map[cat_slug],
                    "summary": summary,
                    "description": desc,
                    "eligibility": elig,
                    "required_documents": docs,
                    "office_location": office,
                    "contact_email": email,
                    "contact_phone": phone,
                    "availability_hours": hours,
                    "processing_time": proc,
                    "external_url": ext_url,
                    "is_featured": featured,
                    "is_active": True,
                    "created_by": admin_user,
                },
            )

        # 3. Demo Student Accounts
        student1, created_s1 = User.objects.get_or_create(
            username="student_demo",
            defaults={
                "email": "maya.rahman@campus-issp.edu.cn",
                "full_name": "Maya Rahman",
                "student_id": "IS2026001",
                "nationality": "Bangladesh",
                "university": "International College of Engineering",
                "phone": "+86 138-0013-8001",
                "role": User.Role.STUDENT,
                "bio": "Computer Science undergraduate focusing on distributed web systems.",
            },
        )
        if created_s1:
            student1.set_password(os.getenv("DEMO_STUDENT_PASSWORD") or "StudentPass2026!")
            student1.save()

        student2, created_s2 = User.objects.get_or_create(
            username="student_alex",
            defaults={
                "email": "alex.kovacs@campus-issp.edu.cn",
                "full_name": "Alex Kovacs",
                "student_id": "IS2026002",
                "nationality": "Hungary",
                "university": "School of Economics & Management",
                "phone": "+86 138-0013-8002",
                "role": User.Role.STUDENT,
            },
        )
        if created_s2:
            student2.set_password(None if os.getenv("DEMO_STUDENT_PASSWORD") else "StudentPass2026!")
            student2.save()

        # 4. Announcements
        now = timezone.now()
        announcements = [
            (
                "Spring 2027 Residence Permit Renewal Window Opens",
                "Submit visa support letter requests at least 30 days before your permit expires.",
                "Students whose residence permits expire before March 15, 2027 must submit their digital application via the Service Requests tab with a scanned passport bio page, current visa stamp, and updated accommodation registration slip.",
                Announcement.Priority.URGENT,
                Announcement.Status.PUBLISHED,
                True,
            ),
            (
                "On-Campus Bank Card Assistance Desk This Thursday",
                "ICBC representatives will visit Student Center Hall 1F from 13:30 to 16:30.",
                "New students needing a UnionPay debit card or passport identity updates for Alipay/WeChat Pay can bring their original passport, student ID, and active Chinese SIM card.",
                Announcement.Priority.IMPORTANT,
                Announcement.Status.PUBLISHED,
                True,
            ),
            (
                "Winter Break Dormitory Access & Heating Schedule",
                "All international dormitories remain open during winter holiday.",
                "Please register your holiday travel plans with the dormitory reception before leaving campus. Heating remains active 24/7 in all residence halls.",
                Announcement.Priority.NORMAL,
                Announcement.Status.PUBLISHED,
                False,
            ),
        ]
        for title, summary, body, priority, status_val, pinned in announcements:
            Announcement.objects.get_or_create(
                title=title,
                defaults={
                    "summary": summary,
                    "body": body,
                    "priority": priority,
                    "status": status_val,
                    "is_pinned": pinned,
                    "publish_at": now,
                    "author": admin_user,
                },
            )

        # 5. FAQs
        faqs = [
            ("housing-psb-registration", "How soon must I register off-campus housing with the PSB?", "You must register within 24 hours of checking into an off-campus apartment, changing addresses, or receiving a renewed passport.", 1),
            ("visa-residence-permit", "When should I apply to renew my student residence permit?", "Begin the renewal process at least 30 days prior to your permit expiration date to allow time for university endorsement and PSB processing.", 2),
            ("banking-mobile-payments", "Can I use Alipay and WeChat Pay with a foreign bank card?", "Yes, both platforms allow linking international Visa/Mastercard cards, though having a local UnionPay debit card eliminates small-merchant restrictions and foreign FX fees.", 3),
            ("healthcare-insurance", "What documents are needed for medical insurance reimbursement?", "Keep your official hospital invoice (fapiao), itemized fee list, medical diagnosis note, prescription, and passport copy.", 4),
            ("transit-high-speed-rail", "How do I board a high-speed train using my foreign passport?", "Verify your passport inside the Railway 12306 app. At the station, scan your original passport directly at the manual/passport e-gate lane.", 5),
        ]
        for cat_slug, q, a, order in faqs:
            FAQ.objects.get_or_create(
                question=q,
                defaults={
                    "category": cat_map[cat_slug],
                    "answer": a,
                    "sort_order": order,
                    "is_published": True,
                    "created_by": admin_user,
                },
            )

        # 6. Knowledge Base Articles
        articles = [
            (
                "visa-residence-permit",
                "Complete Checklist for China Residence Permit Extension",
                "Avoid delays with this verified step-by-step extension checklist.",
                "## Step 1: Gather Documents\nBring your original passport, valid accommodation registration slip, current residence permit copy, and university enrollment certificate.\n\n## Step 2: Request University Support Letter\nSubmit a service request in CampusPilot AI under Visa & Residence Permit.\n\n## Step 3: Book Exit-Entry Bureau Appointment\nAfter receiving your stamped letter, schedule your in-person biometric appointment at the Municipal Exit-Entry Administration.",
                "visa,residence,psb,extension",
            ),
            (
                "banking-mobile-payments",
                "Step-by-Step Guide to Binding UnionPay Cards to Alipay & WeChat Pay",
                "Fast identity verification tips for seamless cashless life in China.",
                "1. Open Alipay or WeChat and go to Me -> Settings -> Account & Security.\n2. Complete passport real-name verification using the exact uppercase name order printed on your passport.\n3. Add your Chinese UnionPay debit card linked to your registered +86 phone number.\n4. Enable small-amount password-free payment for metro rides and convenience stores.",
                "alipay,wechat,unionpay,banking",
            ),
            (
                "sim-campus-network",
                "Connecting to Eduroam & Campus Wi-Fi on Laptop and Phone",
                "Quick configuration guide for university internet access.",
                "Select the `eduroam` SSID, enter your full university email address as username, and use your unified campus portal password. For China telecom SIM registration, visit the North Gate kiosk with your original passport.",
                "wifi,eduroam,sim,internet",
            ),
        ]
        for cat_slug, title, summary, body, tags in articles:
            KnowledgeArticle.objects.get_or_create(
                title=title,
                defaults={
                    "category": cat_map[cat_slug],
                    "summary": summary,
                    "body": body,
                    "tags": tags,
                    "status": KnowledgeArticle.Status.PUBLISHED,
                    "author": admin_user,
                },
            )

        # 7. Sample Service Requests
        if not ServiceRequest.objects.exists():
            visa_svc = Service.objects.filter(category=cat_map["visa-residence-permit"]).first()
            acad_svc = Service.objects.filter(category=cat_map["academic-registration"]).first()
            req1 = ServiceRequest.objects.create(
                reference_code="ISSP-DEMO0001",
                student=student1,
                service=visa_svc,
                category=cat_map["visa-residence-permit"],
                assigned_to=admin_user,
                subject="Spring 2027 Residence Permit Support Letter",
                description="My current residence permit expires on 2027-02-28. I have updated my accommodation slip and need the stamped university visa support letter.",
                priority=ServiceRequest.Priority.HIGH,
                status=ServiceRequest.Status.UNDER_REVIEW,
                admin_remarks="Documents received. Verifying enrollment record with registrar.",
            )
            RequestStatusLog.objects.create(request=req1, changed_by=student1, from_status="", to_status="PENDING", remark="Request submitted by student.")
            RequestStatusLog.objects.create(request=req1, changed_by=admin_user, from_status="PENDING", to_status="UNDER_REVIEW", remark="Documents received. Verifying enrollment record with registrar.")
            RequestComment.objects.create(request=req1, author=admin_user, body="We will notify you as soon as the stamped letter is ready at Room 204.")

            req2 = ServiceRequest.objects.create(
                reference_code="ISSP-DEMO0002",
                student=student1,
                service=acad_svc,
                category=cat_map["academic-registration"],
                subject="Bilingual Enrollment Certificate for Bank Verification",
                description="Need an English/Chinese stamped enrollment letter to upgrade my ICBC debit card daily transfer limit.",
                priority=ServiceRequest.Priority.NORMAL,
                status=ServiceRequest.Status.COMPLETED,
                admin_remarks="Stamped certificate ready for pickup.",
            )
            RequestStatusLog.objects.create(request=req2, changed_by=student1, from_status="", to_status="PENDING", remark="Request submitted by student.")
            RequestStatusLog.objects.create(request=req2, changed_by=admin_user, from_status="PENDING", to_status="COMPLETED", remark="Stamped certificate ready for pickup.")

            req3 = ServiceRequest.objects.create(
                reference_code="ISSP-DEMO0003",
                student=student2,
                category=cat_map["housing-psb-registration"],
                subject="Dormitory Room 412 Air Conditioner Inspection",
                description="Heating mode turns off after 15 minutes in Building B, Room 412.",
                priority=ServiceRequest.Priority.NORMAL,
                status=ServiceRequest.Status.PENDING,
            )
            RequestStatusLog.objects.create(request=req3, changed_by=student2, from_status="", to_status="PENDING", remark="Request submitted by student.")

            Notification.objects.create(
                recipient=student1,
                title="Update on ISSP-DEMO0001: UNDER_REVIEW",
                message="Documents received. Verifying enrollment record with registrar.",
                notification_type="REQUEST_UPDATED",
                link_url=f"/student/requests/{req1.id}",
            )
            Notification.objects.create(
                recipient=student1,
                title="URGENT: Spring 2027 Residence Permit Renewal Window Opens",
                message="Submit visa support letter requests at least 30 days before your permit expires.",
                notification_type="ANNOUNCEMENT",
                link_url="/student/announcements",
            )

        # 8. Platform Settings
        defaults = [
            ("platform_name", "CampusPilot · International Student Service Platform", "Public display title of the platform", True),
            ("support_email", "support@campus-issp.edu.cn", "Primary international office email", True),
            ("emergency_hotline", "+86 10-6275-9999", "24/7 campus security emergency line", True),
            ("max_upload_mb", "10", "Maximum file upload size in megabytes", False),
            ("maintenance_mode", "false", "Temporarily disable student submissions", True),
        ]
        for key, val, desc, is_pub in defaults:
            PlatformSetting.objects.get_or_create(
                key=key,
                defaults={"value": val, "description": desc, "is_public": is_pub, "updated_by": admin_user},
            )

        self.stdout.write(self.style.SUCCESS("Seeded demo data successfully (idempotent)."))
