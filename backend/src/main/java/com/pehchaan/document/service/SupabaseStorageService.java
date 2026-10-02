package com.pehchaan.document.service;

import com.pehchaan.config.SupabaseStorageProperties;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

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
            // If the signedURL is a relative path starting with /storage, prepend the base URL
            if (signedPath.startsWith("/")) {
                return baseUrl + signedPath;
            }
            return signedPath;
        }
        
        throw new RuntimeException("Failed to generate signed URL");
    }
}
