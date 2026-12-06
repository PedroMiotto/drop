package app.drop.storage;

import java.io.IOException;
import java.io.InputStream;

public interface FileStorageService {
    void store(String key, InputStream inputStream, long sizeBytes, String contentType) throws IOException;
    InputStream load(String key) throws IOException;
    void delete(String key);
}
