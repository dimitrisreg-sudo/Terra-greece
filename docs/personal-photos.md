# Personal photo library

The species panel accepts JPG/JPEG, PNG and WebP files or a folder of those files after local extraction. No personal photograph or filename is uploaded. The three existing Greece catalogue shards are read from the app origin; the application does not send filenames to taxonomy services. Existing public licensed photographs remain unchanged and retain their credits.

The filename (without extension and optional trailing photo number) is matched case-insensitively against the catalogue's exact scientific names and synonyms. Ambiguous and unknown names are skipped and listed in the import report; filenames alone do not verify image identity. Existing catalogue coverage remains unchanged. Images are signature checked and decoded before storage. SHA-256 deduplication is scoped to a species; one species can have several photographs.

The photos are stored in IndexedDB as image blobs keyed by catalogue species key and digest. Each selection is limited to 1,500 files, 500 MiB aggregate and 20 MiB per file; processing is sequential. A failed write is reported and does not undo successful prior writes. Browser quotas, private browsing and clearing site data can remove or block the library. Keep the original archive. Import on each device/browser separately; there is no cloud synchronization. Delete is explicit and requires confirmation. The gallery uses local blob URLs.

Validation uses only synthetic fixture images, never a user's private photo archive.
