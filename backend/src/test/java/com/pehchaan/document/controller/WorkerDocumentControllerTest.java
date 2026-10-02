package com.pehchaan.document.controller;

import com.pehchaan.config.SecurityConfig;
import com.pehchaan.document.dto.DocumentListResponse;
import com.pehchaan.document.dto.DocumentResponse;
import com.pehchaan.document.service.WorkerDocumentService;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockMultipartFile;
import com.pehchaan.document.dto.DocumentAccessResponse;
import com.pehchaan.document.exception.InvalidFileException;
import com.pehchaan.document.exception.DocumentNotFoundException;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({WorkerDocumentController.class, SecurityConfig.class})
@Import(WorkerDocumentControllerTest.TestConfig.class)
public class WorkerDocumentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private static final UUID WORKER_A_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID WORKER_B_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000b");
    private static final UUID USER_WITH_NO_DOCS = UUID.fromString("00000000-0000-0000-0000-00000000000c");

    private static final UUID DOC_A1_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID DOC_B1_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public WorkerDocumentService workerDocumentService() {
            return new WorkerDocumentService(null, null, null) {
                @Override
                public DocumentListResponse getMyDocuments(String auth0UserId) {
                    if (auth0UserId.equals(WORKER_A_USER_ID.toString())) {
                        DocumentResponse a1 = new DocumentResponse(
                                DOC_A1_ID,
                                "Aadhaar card",
                                "Aadhaar card.pdf",
                                "VERIFIED",
                                ZonedDateTime.now().minusDays(5),
                                ZonedDateTime.now()
                        );
                        return new DocumentListResponse(List.of(a1));
                    }
                    if (auth0UserId.equals(WORKER_B_USER_ID.toString())) {
                        DocumentResponse b1 = new DocumentResponse(
                                DOC_B1_ID,
                                "Bank passbook",
                                "passbook.jpg",
                                "PENDING",
                                ZonedDateTime.now(),
                                null
                        );
                        return new DocumentListResponse(List.of(b1));
                    }
                    if (auth0UserId.equals(USER_WITH_NO_DOCS.toString())) {
                        return new DocumentListResponse(List.of());
                    }
                    throw new WorkerNotFoundException("Worker not found");
                }

                @Override
                public DocumentResponse uploadDocument(String auth0UserId, org.springframework.web.multipart.MultipartFile file, String documentType) {
                    if (auth0UserId.equals(USER_WITH_NO_DOCS.toString())) {
                        throw new WorkerNotFoundException("Worker not found");
                    }
                    if (!List.of("IDENTITY_PROOF", "ADDRESS_PROOF", "SKILL_CERTIFICATE", "OTHER").contains(documentType)) {
                        throw new InvalidFileException("Unsupported document type");
                    }
                    if (file.getSize() > 10 * 1024 * 1024) {
                        throw new InvalidFileException("File too large");
                    }
                    if (!List.of("application/pdf", "image/jpeg", "image/png").contains(file.getContentType())) {
                        throw new InvalidFileException("Unsupported file type");
                    }
                    return new DocumentResponse(
                            UUID.randomUUID(),
                            documentType,
                            file.getOriginalFilename(),
                            "PENDING",
                            ZonedDateTime.now(),
                            null
                    );
                }

                @Override
                public DocumentAccessResponse getAccessUrl(String auth0UserId, UUID documentId) {
                    if (auth0UserId.equals(WORKER_A_USER_ID.toString()) && documentId.equals(DOC_A1_ID)) {
                        return new DocumentAccessResponse(documentId, "https://signed.url/a1", ZonedDateTime.now().plusMinutes(5));
                    }
                    if (auth0UserId.equals(WORKER_B_USER_ID.toString()) && documentId.equals(DOC_B1_ID)) {
                        return new DocumentAccessResponse(documentId, "https://signed.url/b1", ZonedDateTime.now().plusMinutes(5));
                    }
                    throw new DocumentNotFoundException("Document not found");
                }
            };
        }
    }

    @Test
    public void unauthenticatedRequest_Returns401() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/documents"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    public void authenticatedUserWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/documents")
                        .with(jwt().jwt(builder -> builder.claim("role", "USER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void authenticatedWorkerWithDocs_Returns200AndOnlyOwnDocs_IsolationWorkerA() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/documents")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.documents[0].id").value(DOC_A1_ID.toString()))
                .andExpect(jsonPath("$.documents.length()").value(1));
    }

    @Test
    public void authenticatedWorkerWithDocs_Returns200AndOnlyOwnDocs_IsolationWorkerB() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/documents")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_B_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.documents[0].id").value(DOC_B1_ID.toString()))
                .andExpect(jsonPath("$.documents.length()").value(1));
    }

    @Test
    public void authenticatedWorkerWithNoDocs_Returns200Empty() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/documents")
                        .with(jwt().jwt(builder -> builder.subject(USER_WITH_NO_DOCS.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.documents").isEmpty());
    }

    @Test
    public void authenticatedUserWithoutProfile_Returns404() throws Exception {
        UUID unknownId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me/documents")
                        .with(jwt().jwt(builder -> builder.subject(unknownId.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    // Test A — Unauthenticated upload
    @Test
    public void unauthenticatedUpload_Returns401() throws Exception {
        byte[] validPdf = new byte[]{0x25, 0x50, 0x44, 0x46, 0x2D};
        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", validPdf);
        mockMvc.perform(multipart("/api/v1/workers/me/documents")
                        .file(file)
                        .param("documentType", "IDENTITY_PROOF"))
                .andExpect(status().isUnauthorized());
    }

    // Test B — Non-worker upload
    @Test
    public void nonWorkerUpload_Returns403() throws Exception {
        byte[] validPdf = new byte[]{0x25, 0x50, 0x44, 0x46, 0x2D};
        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", validPdf);
        mockMvc.perform(multipart("/api/v1/workers/me/documents")
                        .file(file)
                        .param("documentType", "IDENTITY_PROOF")
                        .with(jwt().jwt(builder -> builder.claim("role", "CONTRACTOR"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isForbidden());
    }

    // Test C — Valid worker upload
    @Test
    public void validWorkerUpload_Returns200() throws Exception {
        byte[] validPdf = new byte[]{0x25, 0x50, 0x44, 0x46, 0x2D};
        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", validPdf);
        mockMvc.perform(multipart("/api/v1/workers/me/documents")
                        .file(file)
                        .param("documentType", "IDENTITY_PROOF")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.documentType").value("IDENTITY_PROOF"))
                .andExpect(jsonPath("$.fileName").value("test.pdf"))
                .andExpect(jsonPath("$.storagePath").doesNotExist()); // Test K (part 1)
    }

    // Test D — Invalid document type
    @Test
    public void invalidDocumentType_Returns400() throws Exception {
        byte[] validPdf = new byte[]{0x25, 0x50, 0x44, 0x46, 0x2D};
        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", validPdf);
        mockMvc.perform(multipart("/api/v1/workers/me/documents")
                        .file(file)
                        .param("documentType", "INVALID_TYPE")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isBadRequest());
    }

    // Test E — Oversized file
    @Test
    public void oversizedFile_Returns400() throws Exception {
        byte[] largeContent = new byte[10 * 1024 * 1024 + 1];
        largeContent[0] = 0x25; largeContent[1] = 0x50; largeContent[2] = 0x44; largeContent[3] = 0x46; largeContent[4] = 0x2D;
        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", largeContent);
        mockMvc.perform(multipart("/api/v1/workers/me/documents")
                        .file(file)
                        .param("documentType", "IDENTITY_PROOF")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isBadRequest());
    }

    // Test F — Unsupported file type
    @Test
    public void unsupportedFileType_Returns400() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "test.exe", "application/x-msdownload", "dummy content".getBytes());
        mockMvc.perform(multipart("/api/v1/workers/me/documents")
                        .file(file)
                        .param("documentType", "IDENTITY_PROOF")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isBadRequest());
    }

    // Test G — Worker without profile
    @Test
    public void workerWithoutProfileUpload_Returns404() throws Exception {
        byte[] validPdf = new byte[]{0x25, 0x50, 0x44, 0x46, 0x2D};
        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", validPdf);
        mockMvc.perform(multipart("/api/v1/workers/me/documents")
                        .file(file)
                        .param("documentType", "IDENTITY_PROOF")
                        .with(jwt().jwt(builder -> builder.subject(USER_WITH_NO_DOCS.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    // Test H — Document access by owner
    @Test
    public void documentAccessByOwner_Returns200() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/documents/" + DOC_A1_ID + "/access")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value("https://signed.url/a1"))
                .andExpect(jsonPath("$.storagePath").doesNotExist()); // Test K (part 2)
    }

    // Test I — Cross-worker document access
    @Test
    public void crossWorkerDocumentAccess_Returns404() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/documents/" + DOC_B1_ID + "/access")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    // Test J — Missing document
    @Test
    public void missingDocumentAccess_Returns404() throws Exception {
        UUID unknownDoc = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me/documents/" + unknownDoc + "/access")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }
}
