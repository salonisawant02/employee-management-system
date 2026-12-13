
package com.employee.leave;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class LeaveService {

    private final LeaveRepository leaveRepository;

    private final RestClient notificationClient =
            RestClient.create("http://localhost:8082");

    public LeaveService(LeaveRepository leaveRepository) {
        this.leaveRepository = leaveRepository;
    }

    public Leave applyLeave(Leave leave) {

        if (leave.getStartDate().isAfter(leave.getEndDate())) {
            throw new IllegalArgumentException(
                    "Start date cannot be after end date");
        }

        leave.setStatus("PENDING");
        leave.setRejectionReason(null);

        Leave savedLeave = leaveRepository.save(leave);

        sendNotification(
                savedLeave.getEmployeeId(),
                "Leave Application Submitted",
                "Your " + savedLeave.getLeaveType()
                        + " leave request has been submitted successfully and is pending approval.",
                "LEAVE"
        );

        return savedLeave;
    }

    public List<Leave> getAllLeaves() {
        return leaveRepository.findAll();
    }

    public Leave getLeaveById(Long id) {
        return leaveRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Leave application not found"));
    }

    public List<Leave> getLeavesByEmployee(Long employeeId) {
        return leaveRepository.findByEmployeeId(employeeId);
    }

    public List<Leave> getLeavesByStatus(String status) {
        return leaveRepository.findByStatus(status.toUpperCase());
    }

    public Leave approveLeave(Long id) {

        Leave leave = getLeaveById(id);

        if (!"PENDING".equals(leave.getStatus())) {
            throw new IllegalStateException(
                    "Only pending leave can be approved");
        }

        leave.setStatus("APPROVED");
        leave.setRejectionReason(null);

        Leave updatedLeave = leaveRepository.save(leave);

        sendNotification(
                updatedLeave.getEmployeeId(),
                "Leave Approved",
                "Your " + updatedLeave.getLeaveType()
                        + " leave request has been approved.",
                "LEAVE"
        );

        return updatedLeave;
    }

    public Leave rejectLeave(Long id, String rejectionReason) {

        Leave leave = getLeaveById(id);

        if (!"PENDING".equals(leave.getStatus())) {
            throw new IllegalStateException(
                    "Only pending leave can be rejected");
        }

        if (rejectionReason == null || rejectionReason.isBlank()) {
            throw new IllegalArgumentException(
                    "Rejection reason is required");
        }

        leave.setStatus("REJECTED");
        leave.setRejectionReason(rejectionReason);

        Leave updatedLeave = leaveRepository.save(leave);

        sendNotification(
                updatedLeave.getEmployeeId(),
                "Leave Rejected",
                "Your " + updatedLeave.getLeaveType()
                        + " leave request was rejected. Reason: "
                        + rejectionReason,
                "LEAVE"
        );

        return updatedLeave;
    }

    public void deleteLeave(Long id) {

        Leave leave = getLeaveById(id);

        leaveRepository.delete(leave);
    }

    private void sendNotification(
            Long employeeId,
            String title,
            String message,
            String type) {

        if (employeeId == null) {
            return;
        }

        try {

            Map<String, Object> notification = Map.of(
                    "userId", employeeId,
                    "title", title,
                    "message", message,
                    "type", type
            );

            notificationClient.post()
                    .uri("/api/notifications")
                    .body(notification)
                    .retrieve()
                    .toBodilessEntity();

        } catch (RestClientException error) {

            System.err.println(
                    "Notification service error: "
                            + error.getMessage());

        }
    }
}
