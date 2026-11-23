package com.campus.campus_space.timetable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalTime;
import java.util.List;

public interface TimetableSlotRepository extends JpaRepository<TimetableSlot, Long> {

    List<TimetableSlot> findByModuleId(Long moduleId);
    List<TimetableSlot> findByVenueId(Long venueId);
    List<TimetableSlot> findByLecturerId(Long lecturerId);
    List<TimetableSlot> findByOwnerId(Long ownerId);

    // Overlap check scoped to one user's slots — only used for STAFF
    @Query("""
        SELECT s FROM TimetableSlot s
        WHERE s.ownerId = :ownerId
          AND s.dayOfWeek = :dayOfWeek
          AND s.startTime < :endTime
          AND s.endTime > :startTime
    """)
    List<TimetableSlot> findOwnerClashes(
        @Param("ownerId") Long ownerId,
        @Param("dayOfWeek") Integer dayOfWeek,
        @Param("startTime") LocalTime startTime,
        @Param("endTime") LocalTime endTime
    );
}