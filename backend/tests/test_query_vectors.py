import sys
from datetime import datetime, timezone
from unittest.mock import Mock

import pytest

from apps.knowledge_base.management.commands.search_articles import Command


def test_query_vectors_match_exact_text_and_current_revision(settings, tmp_path, monkeypatch):
    np = pytest.importorskip("numpy")
    settings.BASE_DIR = tmp_path
    folder = tmp_path / ".rag"
    folder.mkdir()
    now = datetime.now(timezone.utc)
    rows = [dict(id=i, part=1, title=str(i), updated_at=now) for i in (1, 2)]
    np.savez(folder / "article_vectors.npz", model="sentence-transformers/all-MiniLM-L6-v2",
             id=[1, 2], part=[1, 1], title=["1", "2"], updated_at=[now.isoformat()] * 2,
             vectors=np.eye(2), questions=["A", "B"], query_vectors=np.eye(2))
    encoder = Mock()
    encoder.SentenceTransformer.return_value.encode.return_value = np.array([[0., 1.]])
    monkeypatch.setitem(sys.modules, "sentence_transformers", encoder)
    search = Command().semantic
    assert search(["B", "A"], rows) == [[(rows[1], 1.)], [(rows[0], 1.)]]
    assert search(["A"], [dict(rows[0], title="Edited"), rows[1]]) == [[]]
    encoder.SentenceTransformer.assert_not_called()
    assert search(["A changed"], rows) == [[(rows[1], 1.)]]
    encoder.SentenceTransformer.assert_called_once()


def test_reviewed_index_uses_only_exact_published_content(settings, tmp_path, monkeypatch):
    np = pytest.importorskip("numpy")
    settings.BASE_DIR = tmp_path
    monkeypatch.setenv("REVIEWED_INDEX_ONLY", "1")
    monkeypatch.setenv("ENABLE_EMBEDDINGS", "1")
    folder = tmp_path / ".rag"
    folder.mkdir()
    np.savez(folder / "reviewed_vectors.npz", model="sentence-transformers/all-MiniLM-L6-v2",
             title=["One", "Two"], excerpt=["Original", "Other"], vectors=np.eye(2),
             questions=["A"], query_vectors=np.array([[1., 0.]]))
    rows = [dict(id=43, title="One", excerpt="Original"), dict(id=86, title="Two", excerpt="Other")]
    search = Command().semantic
    assert search(["A"], rows) == [[(rows[0], 1.)]]
    assert search(["A"], rows[1:]) == [[]]
    assert search(["A"], [dict(rows[0], excerpt="Edited"), rows[1]]) == [[]]
    from django.core.management.base import CommandError
    with pytest.raises(CommandError, match="outside"):
        search(["unknown"], rows)
    monkeypatch.setenv("ENABLE_EMBEDDINGS", "0")
    with pytest.raises(CommandError, match="disabled"):
        search(["A"], rows)
