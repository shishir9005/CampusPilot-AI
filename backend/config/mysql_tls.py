"""TLS for the FreeDB demo endpoint, which has no DNS name in its certificate."""
import hashlib
import ssl


class FreeDBContext(ssl.SSLContext):
    def wrap_socket(self, *args, **kwargs):
        sock = super().wrap_socket(*args, **kwargs)
        # The CA check has completed. Verify the exact leaf before MySQL login.
        if hashlib.sha256(sock.getpeercert(binary_form=True)).hexdigest() != self.pin:
            sock.close()
            raise ssl.SSLCertVerificationError("FreeDB certificate changed")
        return sock


def mysql_tls(host, ca, pin):
    if not pin:
        return {"ssl_ca": ca, "ssl_verify_cert": True, "ssl_verify_identity": True}
    if host != "sql.freedb.tech" or len(pin) != 64:
        raise ValueError("Invalid FreeDB host or certificate fingerprint")
    context = FreeDBContext(ssl.PROTOCOL_TLS_CLIENT)
    context.load_verify_locations(cafile=ca)
    context.pin = pin.lower()
    context.check_hostname = False  # Exact certificate match replaces DNS matching.
    return {"ssl": context}
