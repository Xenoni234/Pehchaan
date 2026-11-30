package com.pehchaan.document.service;

import com.pehchaan.config.SupabaseStorageProperties;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.web.client.RestClientResponseException;

import java.io.IOException;
import java.util.Map;

@Service
public class SupabaseStorageService {

    private final RestClient restClient;
    private final String bucketName;
    private final String baseUrl;

    public SupabaseStorageService(SupabaseStorageProperties properties) {
        this.baseUrl = properties.getUrl();
        this.restClient = RestClient.builder()
                .baseUrl(this.baseUrl)
                .defaultHeader("apikey", properties.getServiceRoleKey())
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + properties.getServiceRoleKey())
                .build();
        this.bucketName = properties.getStorage().getBucket();
    }

    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);

    /** Creates the private documents bucket on a fresh Supabase project, so uploads work out of the box. */
    @EventListener(ApplicationReadyEvent.class)
    public void ensureBucketExistsAsync() {
        Thread.ofVirtual().name("supabase-bucket-init").start(this::ensureBucketExists);
    }

    public void ensureBucketExists() {
        try {
            restClient.get().uri("/storage/v1/bucket/" + bucketName).retrieve().toBodilessEntity();
        } catch (RestClientResponseException notFound) {
            try {
                restClient.post()
                        .uri("/storage/v1/bucket")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("id", bucketName, "name", bucketName, "public", false))
                        .retrieve()
                        .toBodilessEntity();
                log.info("Created Supabase Storage bucket '{}'", bucketName);
            } catch (Exception e) {
                log.warn("Could not create Supabase Storage bucket '{}': {}", bucketName, e.getMessage());
            }
        } catch (Exception e) {
            log.warn("Could not check Supabase Storage bucket '{}': {}", bucketName, e.getMessage());
        }
    }

    public void uploadFile(String path, MultipartFile file) throws IOException {
        String uploadUrl = "/storage/v1/object/" + bucketName + "/" + path;
        
        restClient.post()
                .uri(uploadUrl)
                .contentType(MediaType.parseMediaType(file.getContentType() != null ? file.getContentType() : MediaType.APPLICATION_OCTET_STREAM_VALUE))
                .body(file.getBytes())
                .retrieve()
                .toBodilessEntity();
    }
    
    public void deleteFile(String path) {
        String deleteUrl = "/storage/v1/object/" + bucketName + "/" + path;
        try {
            restClient.delete()
                    .uri(deleteUrl)
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            // Log warning, swallow exception to not fail the main transaction
        }
    }

    public String createSignedUrl(String path, int expiresInSeconds) {
        String url = "/storage/v1/object/sign/" + bucketName + "/" + path;
        
        Map<String, Integer> requestBody = Map.of("expiresIn", expiresInSeconds);
        
        @SuppressWarnings("unchecked")
        Map<String, String> response = restClient.post()
                .uri(url)
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(Map.class);
                
        if (response != null && response.containsKey("signedURL")) {
            String signedPath = response.get("signedURL");
            // Supabase returns the signed path relative to the Storage API (e.g. /object/sign/...).
            if (signedPath.startsWith("/storage/")) {
                return baseUrl + signedPath;
            }
            if (signedPath.startsWith("/")) {
                return baseUrl + "/storage/v1" + signedPath;
            }
            return signedPath;
        }
        
        throw new RuntimeException("Failed to generate signed URL");
    }
}
