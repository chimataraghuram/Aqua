# Aqua seasonal calendar

The shared seasonal registry uses the user's local timezone and half-open
windows (`start <= now < end`). Moving dates are bundled locally for 2026–2031
so the dashboard, popup and coding-pill projection stay deterministic.

The Hindu dates follow the New Delhi/India Drik Panchang convention (with
regional one-day variation possible for tithi observances). Onam follows the
Kerala Thiruvonam date. Eid-ul-Fitr follows the India civil holiday estimate;
the first Shawwal remains moon-sighting dependent and can move by one day.
Sources used for the 2026–2031 table include [Drik Panchang](https://www.drikpanchang.com/),
[Government of India holiday calendars](https://www.india.gov.in/), and the
published India Eid calendar at [Timeanddate](https://www.timeanddate.com/holidays/india/eid-ul-fitar).

The eight v2.0 additions are Republic Day (Jan 26), Independence Day (Aug 15),
Eid-ul-Fitr, Buddha Purnima, Onam, Govardhan Puja, Bhai Dooj and Children's Day
(Nov 14). When Govardhan Puja or Bhai Dooj falls inside Diwali's multi-day
window, their single-day observances take precedence on their own date. Eid is
explicitly provisional because moon sighting can change the civil date.
