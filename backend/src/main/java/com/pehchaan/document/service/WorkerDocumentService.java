package com.pehchaan.document.service;

import com.pehchaan.document.dto.DocumentListResponse;
import com.pehchaan.document.dto.DocumentResponse;
import com.pehchaan.document.repository.DocumentRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorkerDocumentService {

    private final WorkerRepository workerRepository;
    private final DocumentRepository documentRepository;
    private final SupabaseStorageService storageService;

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
    private static final List<String> ALLOWED_MIME_TYPES = List.of("application/pdf", "image/jpeg", "image/png");
    private static final List<String> ALLOWED_EXTENSIONS = List.of(".pdf", ".jpg", ".jpeg", ".png");
    private static final List<String> ALLOWED_DOC_TYPES = List.of("IDENTITY_PROOF", "ADDRESS_PROOF", "SKILL_CERTIFICATE", "OTHER");

    public WorkerDocumentService(WorkerRepository workerRepository, DocumentRepository documentRepository, SupabaseStorageService storageService) {
        this.workerRepository = workerRepository;
        this.documentRepository = documentRepository;
        this.storageService = storageService;
    }

    @Transactional(readOnly = true)
    public DocumentListResponse getMyDocuments(String auth0UserId) {
        UUID userId = UUID.fromString(auth0UserId);

        Worker worker = workerRepository.findByUserId(userId)
                .orElseThrow(() -> new WorkerNotFoundException("Worker profile not found"));

        List<DocumentResponse> responses = documentRepository.findByWorkerIdOrderByUploadedAtDesc(worker.getId())
                .stream()
                .map(doc -> new DocumentResponse(
                        doc.getId(),
                        doc.getDocumentType(),
                        doc.getFileName(),
                        doc.getVerificationStatus(),
                        doc.getUploadedAt(),
                        doc.getVerifiedAt()
                ))
                .collect(Collectors.toList());

        return new DocumentListResponse(responses);
    }

    @Transactional
    public DocumentResponse uploadDocument(String auth0UserId, org.springframework.web.multipart.MultipartFile file, String documentType) {
        UUID userId = UUID.fromString(auth0UserId);
        Worker worker = workerRepository.findByUserId(userId)
                .orElseThrow(() -> new WorkerNotFoundException("Worker profile not found"));

        if (!ALLOWED_DOC_TYPES.contains(documentType)) {
            throw new com.pehchaan.document.exception.InvalidFileException("Unsupported document type");
        }

        if (file.isEmpty() || file.getSize() > MAX_FILE_SIZE) {
            throw new com.pehchaan.document.exception.InvalidFileException("File is empty or exceeds maximum size of 10MB");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null) {
            throw new com.pehchaan.document.exception.InvalidFileException("File name is missing");
        }

        String lowerName = originalFilename.toLowerCase();
        boolean validExtension = ALLOWED_EXTENSIONS.stream().anyMatch(lowerName::endsWith);
        boolean validMime = ALLOWED_MIME_TYPES.contains(file.getContentType());
        
        byte[] magic = new byte[8];
        try (java.io.InputStream is = file.getInputStream()) {
            is.read(magic);
        } catch (Exception e) {
            throw new com.pehchaan.document.exception.InvalidFileException("Could not read file signature");
        }
        
        boolean validSignature = false;
        if (lowerName.endsWith(".pdf") && magic[0] == 0x25 && magic[1] == 0x50 && magic[2] == 0x44 && magic[3] == 0x46) { // %PDF
            validSignature = true;
        } else if ((lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) && magic[0] == (byte) 0xFF && magic[1] == (byte) 0xD8 && magic[2] == (byte) 0xFF) { // JPEG
            validSignature = true;
        } else if (lowerName.endsWith(".png") && magic[0] == (byte) 0x89 && magic[1] == 0x50 && magic[2] == 0x4E && magic[3] == 0x47) { // PNG
            validSignature = true;
        }

        if (!validExtension || !validMime || !validSignature) {
            throw new com.pehchaan.document.exception.InvalidFileException("Unsupported or invalid file type. Only authentic PDF, JPEG, and PNG are allowed.");
        }

        UUID documentId = UUID.randomUUID();
        String safeFileName = originalFilename.replaceAll("[^a-zA-Z0-9.-]", "_");
        String storagePath = "workers/" + worker.getId() + "/documents/" + documentId + "/" + safeFileName;

        try {
            storageService.uploadFile(storagePath, file);
        } catch (java.io.IOException e) {
            throw new RuntimeException("Failed to upload file to storage", e);
        }

        com.pehchaan.document.entity.Document document = new com.pehchaan.document.entity.Document();
        document.setId(documentId);
        document.setWorker(worker);
        document.setDocumentType(documentType);
        document.setFileName(originalFilename);
        document.setStoragePath(storagePath);
        document.setVerificationStatus("PENDING");
        document.setUploadedAt(java.time.ZonedDateTime.now());

        try {
            document = documentRepository.save(document);
        } catch (Exception e) {
            storageService.deleteFile(storagePath);
            throw e;
        }

        return new DocumentResponse(
                document.getId(),
                document.getDocumentType(),
                document.getFileName(),
                document.getVerificationStatus(),
                document.getUploadedAt(),
                document.getVerifiedAt()
        );
    }

    @Transactional(readOnly = true)
    public com.pehchaan.document.dto.DocumentAccessResponse getAccessUrl(String auth0UserId, UUID documentId) {
        UUID userId = UUID.fromString(auth0UserId);
        Worker worker = workerRepository.findByUserId(userId)
                .orElseThrow(() -> new WorkerNotFoundException("Worker profile not found"));

        com.pehchaan.document.entity.Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new com.pehchaan.document.exception.DocumentNotFoundException("Document not found"));

        if (!document.getWorker().getId().equals(worker.getId())) {
            throw new com.pehchaan.document.exception.DocumentNotFoundException("Document not found");
        }

        int expiresInSeconds = 300; // 5 minutes
        String signedUrl = storageService.createSignedUrl(document.getStoragePath(), expiresInSeconds);
        java.time.ZonedDateTime expiresAt = java.time.ZonedDateTime.now().plusSeconds(expiresInSeconds);

        return new com.pehchaan.document.dto.DocumentAccessResponse(documentId, signedUrl, expiresAt);
    }
}
