export const policies = {
  checkIn: [
    { title: 'Check-in', text: 'From 2:00 PM' },
    { title: 'Check-out', text: 'Before 12:00 PM' },
    { title: 'Self check-in', text: 'Self check-in via smart lock.' },
    { title: 'Early check-in', text: 'Early check-in is subject to availability at the time of arrival and cannot be guaranteed in advance.' },
    { title: 'Late check-out', text: 'Late check-out is subject to availability and may incur additional charges.' },
    { title: 'Luggage storage', text: 'Guests who wish to store luggage before check-in or after check-out should contact Haristen Living in advance.' },
  ],
  checkInNote: 'Early check-in and late check-out are subject to availability. Additional charges may apply to late check-out.',
  cleaning: [
    { title: 'Daily cleaning', text: 'Daily housekeeping is not included in the standard accommodation rate.' },
    { title: 'Long stays', text: 'For stays of seven nights or longer, guests receive one complimentary cleaning service per week. Please contact Haristen Living in advance to arrange your preferred cleaning time.' },
    { title: 'Additional cleaning', text: 'Additional cleaning services are available upon request for an extra charge.' },
  ],
  rules: [
    { title: 'No smoking indoors', text: 'Smoking is strictly prohibited inside the apartment. Smoke only in balcony or outdoor areas where building regulations permit, and dispose of cigarette waste appropriately.', summary: 'No smoking indoors.' },
    { title: 'No parties or events', text: 'Parties, events, and activities that create excessive noise are not permitted.', summary: 'No parties or events.' },
    { title: 'Quiet hours', text: 'Please maintain a peaceful environment, especially after 10:00 PM, and avoid disturbing neighbouring residents.', summary: 'Quiet hours after 10:00 PM.' },
    { title: 'Visitors', text: 'Please inform Haristen Living in advance if friends or family members plan to visit the apartment.', summary: 'Visitors must be reported in advance.' },
    { title: 'Prohibited items', text: 'Illegal substances, weapons, explosives, flammable hazardous items, and other items prohibited by law are strictly forbidden.', summary: 'Prohibited substances and dangerous items are not allowed.' },
  ],
  facilities: [
    { title: 'Gym', text: 'Open daily from 6:00 AM to 9:00 PM. Please contact Haristen Living before using the gym for access instructions.' },
    { title: 'Swimming pool & amenities floor', text: 'Swimming pool access is prioritised for long-term residents under building management regulations. Short-term guests may access the amenities floor, but swimming pool access depends on building security controls. Haristen Living staff can accompany or assist guests with access upon request between 6:00 AM and 11:45 AM.' },
  ],
  support: [
    { title: 'Access cards', text: 'Please take care of building access cards. Lost or damaged cards incur a replacement charge of USD 30 per card under building management policy.' },
    { title: 'Technical assistance', text: 'If you encounter a problem or technical issue during your stay, please contact Haristen Living promptly. Our team will assist in resolving it.' },
  ],
} as const;
