import hashlib
import ssl
from unittest.mock import Mock, patch

import certifi
import pytest

from config.mysql_tls import mysql_tls


def test_normal_mysql_keeps_hostname_verification():
    options = mysql_tls("db.example.org", certifi.where(), None)
    assert options["ssl_verify_cert"] and options["ssl_verify_identity"]
    with pytest.raises(ValueError):
        mysql_tls("db.example.org", certifi.where(), "a" * 64)


def test_sandbox_requires_ca_and_exact_leaf():
    pin = hashlib.sha256(b"approved").hexdigest()
    context = mysql_tls("sql.freedb.tech", certifi.where(), pin)["ssl"]
    assert context.verify_mode == ssl.CERT_REQUIRED
    sock = Mock()
    with patch.object(ssl.SSLContext, "wrap_socket", return_value=sock):
        sock.getpeercert.return_value = b"approved"
        assert context.wrap_socket(Mock()) is sock
        sock.getpeercert.return_value = b"changed"
        with pytest.raises(ssl.SSLCertVerificationError):
            context.wrap_socket(Mock())
        sock.close.assert_called_once()
