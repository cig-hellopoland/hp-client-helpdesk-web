import React from 'react';
import PropTypes from 'prop-types';
import TextField from '@material-ui/core/TextField';
import format from 'date-fns/format';
import isValid from 'date-fns/isValid';
import parseISO from 'date-fns/parseISO';

function TimeField({
  date, label, onChange, ...props
}) {
  const parsedDate = typeof date === 'string' ? parseISO(date) : date;
  const validDate = parsedDate && isValid(parsedDate);

  const handleChange = (event) => {
    const time = event.target.value;
    if (!time || !validDate) return;

    const [hours, minutes] = time.split(':').map(Number);
    const nextDate = new Date(parsedDate);
    nextDate.setHours(hours, minutes);
    onChange(nextDate);
  };

  return (
    <TextField
      {...props}
      inputProps={{ 'aria-label': label }}
      onChange={handleChange}
      type="time"
      value={validDate ? format(parsedDate, 'HH:mm') : ''}
    />
  );
}

TimeField.propTypes = {
  date: PropTypes.oneOfType([PropTypes.instanceOf(Date), PropTypes.string]),
  label: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};

TimeField.defaultProps = {
  date: null,
};

export default TimeField;
