// Role 2 — PayeeService (integrated from vortex/modules/payments)
// Import paths fixed for budget/src layout

import type { UPIPayee } from '../../shared/schemas/payment';

export const SAMPLE_STUDENT_MERCHANTS: UPIPayee[] = [
  {
    id: 'merch_canteen',
    name: 'Campus Canteen (Block B)',
    handle: 'canteen@campusupi',
    avatar: 'CC',
    verified: true,
    category_id: 'cat_food',
    suggested_reasons: ['Lunch Combo', 'Evening Tea & Samosa', 'Meal Token'],
    location: 'Student Activity Center'
  },
  {
    id: 'merch_books',
    name: 'University Bookstore & Xerox',
    handle: 'books@campusupi',
    avatar: 'UB',
    verified: true,
    category_id: 'cat_books',
    suggested_reasons: ['Lab Manual', 'Textbook Xerox', 'Stationery Purchase'],
    location: 'Academic Block Ground Floor'
  },
  {
    id: 'merch_metro',
    name: 'Delhi Metro Smart Card',
    handle: 'delhimetro@icici',
    avatar: 'DM',
    verified: true,
    category_id: 'cat_travel',
    suggested_reasons: ['Metro Card Top-Up', 'Station Token', 'Weekly Pass'],
    location: 'Metro Station'
  },
  {
    id: 'merch_swiggy',
    name: 'Swiggy Food Delivery',
    handle: 'swiggy@okaxis',
    avatar: 'SW',
    verified: true,
    category_id: 'cat_food',
    suggested_reasons: ['Dinner Delivery', 'Lunch Order', 'Snack Delivery'],
    location: 'Online'
  },
  {
    id: 'merch_xerox',
    name: 'Campus Xerox & Print Center',
    handle: 'xerox@campusupi',
    avatar: 'XP',
    verified: true,
    category_id: 'cat_books',
    suggested_reasons: ['Assignment Printout', 'Notes Xerox', 'Lab Report Print'],
    location: 'Near Main Gate'
  },
  {
    id: 'merch_hostel',
    name: 'Hostel Maintenance Office',
    handle: 'hostel@campusupi',
    avatar: 'HM',
    verified: true,
    category_id: 'cat_utilities',
    suggested_reasons: ['Laundry Tokens', 'Room Maintenance', 'Utility Payment'],
    location: 'Admin Block'
  },
  {
    id: 'merch_zomato',
    name: 'Zomato Food',
    handle: 'zomato@icici',
    avatar: 'ZO',
    verified: true,
    category_id: 'cat_food',
    suggested_reasons: ['Food Order', 'Weekend Treat', 'Group Order'],
    location: 'Online'
  },
  {
    id: 'merch_pvr',
    name: 'PVR INOX Cinemas',
    handle: 'pvrcinemas@hdfcbank',
    avatar: 'PV',
    verified: true,
    category_id: 'cat_leisure',
    suggested_reasons: ['Movie Ticket', 'Weekend Movie', 'Group Outing'],
    location: 'Mall'
  },
];
