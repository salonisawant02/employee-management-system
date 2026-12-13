
package com.employee.auth;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class OtpService {

    private final SecureRandom random = new SecureRandom();
    private final PasswordEncoder passwordEncoder;

    private final ConcurrentHashMap<String, String> otpStorage =
            new ConcurrentHashMap<>();

    private final ConcurrentHashMap<String, LocalDateTime> expiryStorage =
            new ConcurrentHashMap<>();

    public OtpService(PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
    }

    public String generateOtp(String email) {

        String otp = String.format("%06d", random.nextInt(1000000));

        otpStorage.put(email, passwordEncoder.encode(otp));

        expiryStorage.put(email, LocalDateTime.now().plusMinutes(5));

        return otp;
    }

    public boolean verifyOtp(String email, String otp) {

        String storedOtp = otpStorage.get(email);
        LocalDateTime expiry = expiryStorage.get(email);

        if (storedOtp == null || expiry == null) {
            return false;
        }

        if (LocalDateTime.now().isAfter(expiry)) {
            otpStorage.remove(email);
            expiryStorage.remove(email);
            return false;
        }

        if (!passwordEncoder.matches(otp, storedOtp)) {
            return false;
        }

        otpStorage.remove(email);
        expiryStorage.remove(email);

        return true;
    }
}

