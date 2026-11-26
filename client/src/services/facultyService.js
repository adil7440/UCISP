import api from './api';

export const facultyService = {
  // Search faculty members
  searchFaculty: async (params = {}) => {
    const res = await api.get('/faculty/search', { params });
    return res.data;
  },

  // Get single faculty profile with today's status & next available slot
  getFacultyById: async (id) => {
    const res = await api.get(`/faculty/${id}`);
    return res.data;
  },

  // Update faculty profile (cabin, office location, phone, working hours)
  updateFacultyProfile: async (data) => {
    const res = await api.put('/faculty/profile', data);
    return res.data;
  },

  // Get weekly timetable
  getFacultyTimetable: async (id) => {
    const res = await api.get(`/faculty/${id}/timetable`);
    return res.data;
  },

  // Add timetable period
  addTimetableEntry: async (entryData) => {
    const res = await api.post('/faculty/timetable/entry', entryData);
    return res.data;
  },

  // Update timetable period
  updateTimetableEntry: async (entryId, entryData) => {
    const res = await api.put(`/faculty/timetable/entry/${entryId}`, entryData);
    return res.data;
  },

  // Delete timetable period
  deleteTimetableEntry: async (entryId) => {
    const res = await api.delete(`/faculty/timetable/entry/${entryId}`);
    return res.data;
  },

  // Upload timetable document (PDF / image)
  uploadTimetableDocument: async (file) => {
    const formData = new FormData();
    formData.append('document', file);
    const res = await api.post('/faculty/timetable/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  // Get confirmed cabin availability slots
  getFacultyAvailability: async (id, params = {}) => {
    const res = await api.get(`/faculty/${id}/availability`, { params });
    return res.data;
  },

  // Create confirmed cabin slot
  createFacultyAvailability: async (data) => {
    const res = await api.post('/faculty/availability', data);
    return res.data;
  },

  // Delete cabin slot
  deleteFacultyAvailability: async (id) => {
    const res = await api.delete(`/faculty/availability/${id}`);
    return res.data;
  },

  // Quick status
  setQuickStatus: async (data) => {
    const res = await api.post('/faculty/quick-status', data);
    return res.data;
  },

  clearQuickStatus: async () => {
    const res = await api.delete('/faculty/quick-status');
    return res.data;
  },

  // Exceptions (Leave / Busy)
  getScheduleExceptions: async (id, params = {}) => {
    const res = await api.get(`/faculty/${id}/exceptions`, { params });
    return res.data;
  },

  createScheduleException: async (data) => {
    const res = await api.post('/faculty/exceptions', data);
    return res.data;
  },

  deleteScheduleException: async (id) => {
    const res = await api.delete(`/faculty/exceptions/${id}`);
    return res.data;
  },

  // Free slots for a day
  getDailyFreeSlots: async (id, day) => {
    const res = await api.get(`/faculty/${id}/free-slots`, { params: { day } });
    return res.data;
  },

  // Next available slot
  getNextAvailableSlot: async (id) => {
    const res = await api.get(`/faculty/${id}/next-available`);
    return res.data;
  },

  // Find meeting slots tool
  findMeetingSlots: async (id, data) => {
    const res = await api.post(`/faculty/${id}/find-meeting-slots`, data);
    return res.data;
  },
};

export default facultyService;

