
package com.employee.auth;

import java.security.SecureRandom;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OtpService otpService;
    private final EmailService emailService;
    private final EmployeeServiceClient employeeServiceClient;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            OtpService otpService,
            EmailService emailService,
            EmployeeServiceClient employeeServiceClient) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.otpService = otpService;
        this.emailService = emailService;
        this.employeeServiceClient = employeeServiceClient;
    }

    // Employee Registration

    public AuthResponse register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException(
                    "Email is already registered");
        }

        User user = new User();

        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(
                passwordEncoder.encode(request.getPassword()));

        user.setRole("ROLE_EMPLOYEE");

        User savedUser = userRepository.save(user);

        return new AuthResponse(
                "Registration successful",
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail()
        );
    }

    // Login

    public AuthResponse login(LoginRequest request) {

        Optional<User> optionalUser =
                userRepository.findByEmail(request.getEmail());

        if (optionalUser.isEmpty()) {
            throw new IllegalArgumentException(
                    "Invalid email or password");
        }

        User user = optionalUser.get();

        if (!passwordEncoder.matches(
                request.getPassword(), user.getPassword())) {

            throw new IllegalArgumentException(
                    "Invalid email or password");
        }

        String token = jwtService.generateToken(user);

        return new AuthResponse(
                "Login successful",
                user.getId(),
                user.getName(),
                user.getEmail(),
                token,
                user.getRole()
        );
    }

    // Admin Creates Employee

    public AdminEmployeeResponse createEmployee(
            CreateEmployeeRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException(
                    "Email is already registered");
        }

        String temporaryPassword = generateTemporaryPassword();

        // Create employee record in Employee Service

        Integer employeeId =
                employeeServiceClient.createEmployee(request);

        // Create employee login account in Auth Service

        User user = new User();

        user.setName(request.getName());
        user.setEmail(request.getEmail());

        user.setPassword(
                passwordEncoder.encode(temporaryPassword));

        user.setRole("ROLE_EMPLOYEE");
        user.setEmployeeId(employeeId);

        User savedUser = userRepository.save(user);

        return new AdminEmployeeResponse(
                "Employee created successfully",
                savedUser.getId(),
                employeeId,
                savedUser.getName(),
                savedUser.getEmail(),
                savedUser.getRole(),
                temporaryPassword
        );
    }

    // Generate Temporary Password

    private String generateTemporaryPassword() {

        String characters =
                "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$";

        SecureRandom random = new SecureRandom();

        StringBuilder password = new StringBuilder();

        for (int i = 0; i < 12; i++) {

            password.append(
                    characters.charAt(
                            random.nextInt(characters.length())
                    )
            );
        }

        return password.toString();
    }

    // Forgot Password

    public String forgotPassword(String email) {

        Optional<User> optionalUser =
                userRepository.findByEmail(email);

        if (optionalUser.isEmpty()) {
            return "If the email is registered, an OTP will be sent.";
        }

        String otp = otpService.generateOtp(email);

        emailService.sendOtpEmail(email, otp);

        return "If the email is registered, an OTP will be sent.";
    }

    // Reset Password

    public String resetPassword(PasswordResetRequest request) {

        Optional<User> optionalUser =
                userRepository.findByEmail(request.getEmail());

        if (optionalUser.isEmpty()) {
            throw new IllegalArgumentException(
                    "Invalid OTP or email");
        }

        boolean validOtp = otpService.verifyOtp(
                request.getEmail(),
                request.getOtp()
        );

        if (!validOtp) {
            throw new IllegalArgumentException(
                    "Invalid or expired OTP");
        }

        User user = optionalUser.get();

        user.setPassword(
                passwordEncoder.encode(request.getNewPassword()));

        userRepository.save(user);

        return "Password reset successful";
    }
}