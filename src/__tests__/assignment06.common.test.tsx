/**
 * @vitest-environment jsdom
 *
 * Assignment #06 — common test suite (TC01–TC11).
 * The same eleven cases are executed manually in the AppSheet (low-code)
 * implementation; see docs/ASSIGNMENT_06.md, section 4.
 */
import { afterEach, describe, it, expect } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '../App';
import { SAMPLE_BOOKINGS } from '../data';

afterEach(() => cleanup());

type Inputs = { room?: string; current?: string; start?: string; end?: string };

function runCheck({ room, current = '480', start, end }: Inputs) {
  if (room) fireEvent.click(screen.getAllByRole('button', { name: new RegExp(room, 'i') })[0]);
  fireEvent.change(screen.getByLabelText(/Current Time/i), { target: { value: current } });
  if (start !== undefined) fireEvent.change(screen.getByLabelText(/Start Time/i), { target: { value: start } });
  if (end !== undefined) fireEvent.change(screen.getByLabelText(/End Time/i), { target: { value: end } });
  fireEvent.click(screen.getByRole('button', { name: /Check Availability/i }));
  return screen.getByRole('status').getAttribute('data-reason-code');
}

describe('Assignment 06 common test suite', () => {
  it('TC01 normal: Lecture Hall A 630–690 → AVAILABLE', () => {
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '630', end: '690' })).toBe('AVAILABLE');
  });

  it('TC02 overlap: Lecture Hall A 570–630 → BOOKING_OVERLAP', () => {
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '570', end: '630' })).toBe('BOOKING_OVERLAP');
  });

  it('TC03 blocked room: Conference Room B 840–900 → ROOM_BLOCKED', () => {
    render(<App />);
    expect(runCheck({ room: 'Conference Room B', start: '840', end: '900' })).toBe('ROOM_BLOCKED');
  });

  it('TC04 boundary: exactly 120 min touching both bookings 600–720 → AVAILABLE', () => {
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '600', end: '720' })).toBe('AVAILABLE');
  });

  it('TC05 boundary: 121 min 840–961 → INVALID_DURATION', () => {
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '840', end: '961' })).toBe('INVALID_DURATION');
  });

  it('TC06 boundary: start equals current time 480–540 → PAST_START_TIME', () => {
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '480', end: '540' })).toBe('PAST_START_TIME');
  });

  it('TC07 invalid: zero-length interval 840–840 → INVALID_INPUT', () => {
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '840', end: '840' })).toBe('INVALID_INPUT');
  });

  it('TC08 invalid: end beyond day 1330–1500 → INVALID_INPUT (not silently clamped)', () => {
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '1330', end: '1500' })).toBe('INVALID_INPUT');
  });

  it('TC09 invalid: empty Start field → INVALID_INPUT with "valid numbers" message', () => {
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '', end: '690' })).toBe('INVALID_INPUT');
    expect(screen.getByText(/Times must be valid numbers/i)).toBeTruthy();
  });

  it('TC10 error feedback: no room selected → NO_ROOM_SELECTED with message', () => {
    render(<App />);
    expect(runCheck({ start: '630', end: '690' })).toBe('NO_ROOM_SELECTED');
    expect(screen.getByText(/Please select a room first/i)).toBeTruthy();
  });

  it('TC11 repeated operations: same check twice gives same result; data unchanged', () => {
    const before = JSON.stringify(SAMPLE_BOOKINGS);
    render(<App />);
    expect(runCheck({ room: 'Lecture Hall A', start: '570', end: '630' })).toBe('BOOKING_OVERLAP');
    fireEvent.click(screen.getByRole('button', { name: /Check Availability/i }));
    expect(screen.getByRole('status').getAttribute('data-reason-code')).toBe('BOOKING_OVERLAP');
    expect(runCheck({ start: '630', end: '690' })).toBe('AVAILABLE');
    expect(JSON.stringify(SAMPLE_BOOKINGS)).toBe(before);
  });
});
