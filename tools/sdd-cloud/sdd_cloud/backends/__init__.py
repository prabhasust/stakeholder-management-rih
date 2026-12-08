"""The thin cloud layer (plan section 2, point 3): every Google Cloud call goes through base.py's
interfaces. localfs.py is the folder implementation for tests; gcp.py (T019) is Google Cloud."""
from __future__ import annotations

import os

from sdd_cloud.backends.base import ObjectStore
from sdd_cloud.backends.localfs import FolderObjectStore


def open_store() -> ObjectStore:
    """The object store named by the environment: SDD_CLOUD_FOLDER for a folder (tests and the
    local container test). The Google Cloud Storage backend arrives with T019."""
    folder = os.environ.get("SDD_CLOUD_FOLDER")
    if folder:
        return FolderObjectStore(folder)
    raise RuntimeError("No object store: set SDD_CLOUD_FOLDER. The Google Cloud backend comes with T019.")
