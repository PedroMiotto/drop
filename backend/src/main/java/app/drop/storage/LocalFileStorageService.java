package app.drop.storage;

import app.drop.config.DropProperties;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

@Service
@ConditionalOnProperty(name = "drop.storage.type", havingValue = "local", matchIfMissing = true)
public class LocalFileStorageService implements FileStorageService {

    private final Path rootDir;

    public LocalFileStorageService(DropProperties properties) throws IOException {
        this.rootDir = Paths.get(properties.getStorage().getLocalDir()).toAbsolutePath().normalize();
        Files.createDirectories(this.rootDir);
    }

    @Override
    public void store(String key, InputStream inputStream, long sizeBytes, String contentType) throws IOException {
        Path target = resolveSafe(key);
        Files.createDirectories(target.getParent());
        Files.copy(inputStream, target, StandardCopyOption.REPLACE_EXISTING);
    }

    @Override
    public InputStream load(String key) throws IOException {
        Path target = resolveSafe(key);
        return Files.newInputStream(target);
    }

    @Override
    public void delete(String key) {
        try {
            Path target = resolveSafe(key);
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
        }
    }

    private Path resolveSafe(String key) {
        Path resolved = rootDir.resolve(key).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new SecurityException("Caminho de storage inválido.");
        }
        return resolved;
    }
}
