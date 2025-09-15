// src/components/CalendarCustom.js
import React from "react";
import Calendar from "react-calendar";
import 'react-calendar/dist/Calendar.css';
import './calendarCustom.css';

const CalendarCustom = ({ date, onChange }) => {
  return (
    <div className="calendar-container">
      <Calendar
        onChange={onChange}
        value={date}
        calendarType="US"
        className="custom-calendar"
      />
    </div>
  );
};

export default CalendarCustom;
