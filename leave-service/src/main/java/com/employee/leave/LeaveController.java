
package com.employee.leave;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leaves")
@CrossOrigin(origins = "http://localhost:8080")
public class LeaveController {

    private final LeaveService leaveService;

    public LeaveController(LeaveService leaveService) {
        this.leaveService = leaveService;
    }

    private Long getEmployeeId(Authentication authentication) {
        Map<?, ?> details = (Map<?, ?>) authentication.getDetails();
        Object employeeId = details.get("employeeId");

        if (employeeId instanceof Number) {
            return ((Number) employeeId).longValue();
        }

        return null;
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(authority ->
                        authority.getAuthority().equals("ROLE_ADMIN"));
    }

    @PostMapping
    public ResponseEntity<?> applyLeave(
            @RequestBody Leave leave,
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            Long employeeId = getEmployeeId(authentication);

            if (employeeId == null) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("Employee account is not linked to an employee profile");
            }

            leave.setEmployeeId(employeeId);
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(leaveService.applyLeave(leave));
    }

    @GetMapping
    public ResponseEntity<List<Leave>> getAllLeaves() {
        return ResponseEntity.ok(leaveService.getAllLeaves());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getLeaveById(
            @PathVariable Long id,
            Authentication authentication) {

        Leave leave = leaveService.getLeaveById(id);

        if (!isAdmin(authentication)) {
            Long employeeId = getEmployeeId(authentication);

            if (employeeId == null
                    || !employeeId.equals(leave.getEmployeeId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("You are not allowed to access this leave");
            }
        }

        return ResponseEntity.ok(leave);
    }

    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<?> getLeavesByEmployee(
            @PathVariable Long employeeId,
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            Long loggedInEmployeeId = getEmployeeId(authentication);

            if (loggedInEmployeeId == null
                    || !loggedInEmployeeId.equals(employeeId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("You can only view your own leave records");
            }
        }

        return ResponseEntity.ok(
                leaveService.getLeavesByEmployee(employeeId));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<Leave>> getLeavesByStatus(
            @PathVariable String status) {

        return ResponseEntity.ok(
                leaveService.getLeavesByStatus(status));
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<Leave> approveLeave(@PathVariable Long id) {
        return ResponseEntity.ok(leaveService.approveLeave(id));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<Leave> rejectLeave(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {

        return ResponseEntity.ok(
                leaveService.rejectLeave(
                        id, request.get("rejectionReason")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteLeave(
            @PathVariable Long id) {

        leaveService.deleteLeave(id);

        return ResponseEntity.ok(
                Map.of("message", "Leave application deleted successfully"));
    }
}
