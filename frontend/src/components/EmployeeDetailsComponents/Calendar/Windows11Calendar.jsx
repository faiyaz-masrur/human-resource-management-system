import { useState, useEffect, useRef } from 'react';
import './Windows11Calendar.css';

const Windows11Calendar = ({ value, onChange, disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(value ? new Date(value) : null);
  const [view, setView] = useState('days'); // 'days', 'months', 'years'
  const yearsGridRef = useRef(null);
  const calendarRef = useRef(null);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Generate years like React Calendar Picker - around current date
  const generateYears = () => {
    const currentYear = currentDate.getFullYear();
    const startYear = currentYear - 10; // 10 years back
    const endYear = currentYear + 10;   // 10 years forward
    
    const years = [];
    for (let year = startYear; year <= endYear; year++) {
      years.push(year);
    }
    return years;
  };

  const allYears = generateYears();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target)) {
        setIsOpen(false);
        setView('days');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (value) {
      setSelectedDate(new Date(value));
    }
  }, [value]);

  // Regenerate years when current date changes in years view
  useEffect(() => {
    if (view === 'years') {
      // This will trigger re-render with new year range
    }
  }, [currentDate, view]);




  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const handleDateSelect = (day) => {
    const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    setSelectedDate(newDate);
    onChange(newDate.toISOString().split('T')[0]);
    setIsOpen(false);
    setView('days');
  };

  const handleMonthSelect = (monthIndex) => {
    setCurrentDate(new Date(currentDate.getFullYear(), monthIndex, 1));
    setView('days');
  };

  const handleYearSelect = (year) => {
    setCurrentDate(new Date(year, currentDate.getMonth(), 1));
    setView('months');
  };

  const navigate = (direction) => {
    if (view === 'days') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1));
    } else if (view === 'months') {
      setCurrentDate(new Date(currentDate.getFullYear() + direction, currentDate.getMonth(), 1));
    } else if (view === 'years') {
      // In years view, navigate shifts the entire year range
      setCurrentDate(new Date(currentDate.getFullYear() + (direction * 12), currentDate.getMonth(), 1));
    }
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
    onChange(today.toISOString().split('T')[0]);
    setIsOpen(false);
    setView('days');
  };

  // Render Days View
  const renderDaysView = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const today = new Date();
    
    const daysArray = [];
    
    // Previous month days
    const prevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    const prevMonthDays = getDaysInMonth(prevMonth);
    
    for (let i = firstDay - 1; i >= 0; i--) {
      daysArray.push(
        <div key={`prev-${i}`} className="calendar-day other-month">
          {prevMonthDays - i}
        </div>
      );
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const isToday = currentDate.getFullYear() === today.getFullYear() &&
                     currentDate.getMonth() === today.getMonth() &&
                     day === today.getDate();
      
      const isSelected = selectedDate &&
                        currentDate.getFullYear() === selectedDate.getFullYear() &&
                        currentDate.getMonth() === selectedDate.getMonth() &&
                        day === selectedDate.getDate();
      
      daysArray.push(
        <div
          key={`current-${day}`}
          className={`calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`}
          onClick={() => handleDateSelect(day)}
        >
          {day}
        </div>
      );
    }
    
    // Next month days
    const totalCells = 42;
    const nextMonthDays = totalCells - daysArray.length;
    
    for (let day = 1; day <= nextMonthDays; day++) {
      daysArray.push(
        <div key={`next-${day}`} className="calendar-day other-month">
          {day}
        </div>
      );
    }
    
    return (
      <>
        <div className="calendar-grid">
          {days.map(day => (
            <div key={day} className="calendar-day-header">
              {day}
            </div>
          ))}
          {daysArray}
        </div>
        <div className="calendar-footer">
          <button className="today-button" onClick={goToToday}>
            Today
          </button>
        </div>
      </>
    );
  };

  // Render Months View (12 months grid)
  const renderMonthsView = () => {
    return (
      <div className="months-grid">
        {months.map((month, index) => (
          <div
            key={month}
            className={`month-item ${currentDate.getMonth() === index ? 'selected' : ''}`}
            onClick={() => handleMonthSelect(index)}
          >
            {month.substring(0, 3)}
          </div>
        ))}
      </div>
    );
  };

  // Render Years View - Like React Calendar Picker
  const renderYearsView = () => {
    const currentYear = currentDate.getFullYear();
    const todayYear = new Date().getFullYear();
    
    return (
      <div className="years-view">
        <div className="years-grid">
          {allYears.map(year => (
            <div
              key={year}
              className={`year-item ${currentYear === year ? 'selected' : ''} ${year === todayYear ? 'current-year' : ''}`}
              onClick={() => handleYearSelect(year)}
            >
              {year}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const getNavigationLabel = () => {
    if (view === 'days') {
      return `${months[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    } else if (view === 'months') {
      return `${currentDate.getFullYear()}`;
    } else {
      // Show year range in navigation
      return `${allYears[0]} - ${allYears[allYears.length - 1]}`;
    }
  };

  const handleNavigationClick = () => {
    if (view === 'days') {
      setView('months');
    } else if (view === 'months') {
      setView('years');
    }
  };

  const formatDisplayDate = (date) => {
    if (!date) return 'Select date';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="windows11-calendar-container" ref={calendarRef}>
      <div 
        className={`calendar-input ${disabled ? 'disabled' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <input
          type="text"
          value={selectedDate ? formatDisplayDate(selectedDate) : ''}
          readOnly
          placeholder="Select date"
          disabled={disabled}
          className="calendar-display"
        />
        <span className="calendar-icon">📅</span>
      </div>
      
      {isOpen && !disabled && (
        <div className="calendar-popup">
          <div className="calendar-header">
            <button 
              className="nav-button" 
              onClick={() => navigate(-1)}
              type="button"
            >
              ‹
            </button>
            
            <div 
              className={`navigation-label ${view !== 'years' ? 'clickable' : ''}`}
              onClick={view !== 'years' ? handleNavigationClick : undefined}
            >
              {getNavigationLabel()}
            </div>
            
            <button 
              className="nav-button" 
              onClick={() => navigate(1)}
              type="button"
            >
              ›
            </button>
          </div>
          
          <div className="calendar-content">
            {view === 'days' && renderDaysView()}
            {view === 'months' && renderMonthsView()}
            {view === 'years' && renderYearsView()}
          </div>
        </div>
      )}
    </div>
  );
};

export default Windows11Calendar;