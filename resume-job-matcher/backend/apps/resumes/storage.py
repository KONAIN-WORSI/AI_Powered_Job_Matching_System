from cloudinary_storage.storage import MediaCloudinaryStorage

class CustomCloudinaryStorage(MediaCloudinaryStorage):
    def _save(self, name, content):
        public_id = super()._save(name, content)

        if hasattr(content, 'file'):
            content.file.cloudinary_public_id = public_id


        return public_id