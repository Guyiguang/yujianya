import { countOccupiedSeats } from './bookings.service';

describe('countOccupiedSeats', () => {
  it('名额未满可约', () => {
    expect(countOccupiedSeats(10, 9)).toEqual({ ok: true, remaining: 1 });
  });

  it('满员不可约', () => {
    expect(countOccupiedSeats(10, 10)).toEqual({ ok: false, remaining: 0 });
  });
});
