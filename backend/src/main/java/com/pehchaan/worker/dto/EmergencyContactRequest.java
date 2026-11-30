package com.pehchaan.worker.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmergencyContactRequest(
        @NotBlank(message = "Please enter a name")
        @Size(max = 255, message = "Name is too long")
        String name,

        @NotBlank(message = "Please enter a phone number")
        @Pattern(regexp = "^(\\+91)?[\\s-]*[6-9](\\d[\\s-]*){9}$", message = "Enter a valid 10-digit Indian mobile number")
        String phone,

        @Size(max = 50, message = "Relationship is too long")
        String relationship
) {
}
