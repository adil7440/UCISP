import React, { useState, useRef } from 'react';
import {
  Upload,
  ScanLine,
  CheckCircle2,
  AlertCircle,
  Trash2,
  FileSpreadsheet,
  Users,
  Sparkles,
  Lock,
  Calendar,
  Layers,
  ArrowRight,
  RefreshCw,
  Edit2,
  Building2,
  GraduationCap
} from 'lucide-react';
import api from '../../services/api';

export const StudentSheetOcrUpload = ({ onEnrollmentComplete }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [enrollSuccessMessage, setEnrollSuccessMessage] = useState('');

  // Extracted student records
  const [extractedStudents, setExtractedStudents] = useState([]);
  const [searchFilter, setSearchFilter] = useState('');

  // Batch defaults
  const [batchSemester, setBatchSemester] = useState(5);
  const [batchDepartment, setBatchDepartment] = useState('Computer Science & Engineering');
  const [batchAcademicYear, setBatchAcademicYear] = useState('2025-2026');

  const fileInputRef = useRef(null);

  // Handle file selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setOcrError('');
    setEnrollSuccessMessage('');
  };

  // Run OCR Extraction
  const handleExtractOcr = async (customImagePath = null) => {
    if (!selectedFile && !customImagePath) {
      setOcrError('Please select or drop an image file of the student sheet.');
      return;
    }

    try {
      setIsExtracting(true);
      setOcrError('');
      setEnrollSuccessMessage('');

      let res;
      if (customImagePath) {
        res = await api.post('/admin/extract-students-ocr', {
          imagePath: customImagePath,
        });
      } else {
        const formData = new FormData();
        formData.append('sheetImage', selectedFile);
        res = await api.post('/admin/extract-students-ocr', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      if (res.data.success) {
        setExtractedStudents(res.data.students || []);
        if (res.data.students?.length === 0) {
          setOcrError('No student rows could be detected. Please ensure image columns are clearly visible.');
        }
      }
    } catch (err) {
      console.error('OCR Extraction error:', err);
      setOcrError(err.response?.data?.message || 'Failed to extract data via OCR. Please try again.');
    } finally {
      setIsExtracting(false);
    }
  };

  // Modify cell value in extracted table
  const handleStudentFieldChange = (index, field, value) => {
    setExtractedStudents((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      if (field === 'srn') {
        const cleanSrn = value.trim().toUpperCase();
        updated[index].email = `${cleanSrn.toLowerCase()}@kletech.ac.in`;
      }
      return updated;
    });
  };

  // Remove a row
  const handleRemoveStudent = (index) => {
    setExtractedStudents((prev) => prev.filter((_, i) => i !== index));
  };

  // Bulk Register Students
  const handleBulkEnroll = async () => {
    if (extractedStudents.length === 0) return;

    try {
      setIsEnrolling(true);
      setOcrError('');
      setEnrollSuccessMessage('');

      const res = await api.post('/admin/bulk-register-students', {
        students: extractedStudents.map((s) => ({
          ...s,
          semester: Number(batchSemester),
          academicYear: batchAcademicYear,
          department: batchDepartment,
        })),
        defaultSemester: Number(batchSemester),
        defaultAcademicYear: batchAcademicYear,
        defaultDepartment: batchDepartment,
      });

      if (res.data.success) {
        setEnrollSuccessMessage(
          `🎉 ${res.data.message} All students can now sign in using their SRN and Date of Birth!`
        );
        if (onEnrollmentComplete) {
          onEnrollmentComplete();
        }
      }
    } catch (err) {
      setOcrError(err.response?.data?.message || 'Failed to enroll students.');
    } finally {
      setIsEnrolling(false);
    }
  };

  // Filtered view
  const filteredStudents = extractedStudents.filter((s) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.srn.toLowerCase().includes(q) ||
      s.dob.toLowerCase().includes(q) ||
      s.section.toLowerCase().includes(q)
    );
  });

  const alreadyExistingCount = extractedStudents.filter((s) => s.alreadyExists).length;
  const newStudentsCount = extractedStudents.length - alreadyExistingCount;

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Banner Card */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold text-indigo-200">
              <ScanLine className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
              <span>Automated Roster Sheet Processing</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Bulk Student Enrollment via Sheet Image (OCR)
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100 max-w-2xl leading-relaxed">
              Upload a photo or scanned copy of the student roster sheet (with SRN, Name, Date of Birth, and Division).
              The system automatically parses all records and provisions accounts with <strong>Date of Birth as login password</strong>.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
              <span className="block text-2xl font-black text-amber-300">DOB</span>
              <span className="text-[10px] text-indigo-200 uppercase font-bold tracking-wider">
                Student Password
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Zone & Quick Sample Load */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              <span>Step 1: Upload Roster Sheet Image</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Supports PNG, JPG, or JPEG images with printed student roster tables.
            </p>
          </div>

          {/* Quick Sample Button */}
          <button
            type="button"
            onClick={() => {
              handleExtractOcr('C:/Users/Adil/.gemini/antigravity/brain/00e27ad3-0294-43ea-a18c-dd1c79339ba1/.user_uploaded/media_1795536929167_e0e81496.png');
            }}
            disabled={isExtracting}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 transition-all self-start sm:self-auto"
            title="Extract data directly from the user uploaded roster sheet"
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Load & Extract from Uploaded Sheet</span>
          </button>
        </div>

        {/* Dropzone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/30 hover:bg-indigo-50/60 rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all group flex flex-col items-center justify-center gap-3"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/png, image/jpeg, image/jpg"
            className="hidden"
          />

          <div className="w-14 h-14 rounded-2xl bg-indigo-100 group-hover:bg-indigo-600 text-indigo-600 group-hover:text-white flex items-center justify-center transition-all shadow-xs">
            <Upload className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-800">
              {selectedFile ? selectedFile.name : 'Click or drag & drop student sheet image here'}
            </p>
            <p className="text-xs text-slate-500">
              High resolution photo or screenshot (PNG, JPG)
            </p>
          </div>

          {previewUrl && (
            <div className="mt-2 p-2 bg-white rounded-xl border border-slate-200 shadow-xs max-h-40 overflow-hidden">
              <img
                src={previewUrl}
                alt="Roster Sheet Preview"
                className="h-28 object-contain rounded-lg mx-auto"
              />
            </div>
          )}
        </div>

        {/* Extraction Button */}
        {selectedFile && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => handleExtractOcr()}
              disabled={isExtracting}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50"
            >
              {isExtracting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Scanning & Extracting via OCR...</span>
                </>
              ) : (
                <>
                  <ScanLine className="w-4 h-4" />
                  <span>Run OCR Sheet Extraction</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Status Messages */}
        {isExtracting && (
          <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl flex items-center gap-3 text-xs text-indigo-800 animate-pulse">
            <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin shrink-0" />
            <div>
              <p className="font-bold">Analyzing sheet layout & extracting tabular data...</p>
              <p className="text-[11px] text-indigo-600">
                Detecting student SRNs, student names, date of birth, and class divisions.
              </p>
            </div>
          </div>
        )}

        {ocrError && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{ocrError}</span>
          </div>
        )}

        {enrollSuccessMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-xs text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{enrollSuccessMessage}</span>
          </div>
        )}
      </div>

      {/* Step 2: Extracted Data Review & Batch Configuration */}
      {extractedStudents.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Step 2: Review & Verify Extracted Records ({extractedStudents.length} Students)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify the parsed details before final enrollment. You can edit any cell directly.
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {newStudentsCount} New to Add
              </span>
              {alreadyExistingCount > 0 && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  {alreadyExistingCount} Already in DB
                </span>
              )}
            </div>
          </div>

          {/* Batch Default Settings Bar */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                Department
              </label>
              <select
                value={batchDepartment}
                onChange={(e) => setBatchDepartment(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                <option value="Electronics & Communication Engineering">Electronics & Communication Engineering</option>
                <option value="Electrical & Electronics Engineering">Electrical & Electronics Engineering</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Civil Engineering">Civil Engineering</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
                Semester
              </label>
              <select
                value={batchSemester}
                onChange={(e) => setBatchSemester(Number(e.target.value))}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500/20"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                Academic Year
              </label>
              <input
                type="text"
                value={batchAcademicYear}
                onChange={(e) => setBatchAcademicYear(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500/20"
                placeholder="2025-2026"
              />
            </div>
          </div>

          {/* Search Filter for Table */}
          <div className="flex items-center justify-between gap-4">
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search extracted students by SRN, name, or DOB..."
              className="w-full max-w-sm px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
            />

            <span className="text-xs text-slate-400 font-medium hidden sm:inline">
              Showing {filteredStudents.length} of {extractedStudents.length} records
            </span>
          </div>

          {/* Extracted Students Table */}
          <div className="border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3 w-12 text-center">#</th>
                  <th className="py-3 px-3">SRN</th>
                  <th className="py-3 px-3">Student Name</th>
                  <th className="py-3 px-3">
                    <span className="flex items-center gap-1 text-indigo-700">
                      <Lock className="w-3 h-3 text-indigo-600" />
                      Date of Birth (Password)
                    </span>
                  </th>
                  <th className="py-3 px-3 w-16 text-center">Div</th>
                  <th className="py-3 px-3">Institutional Email</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 w-12 text-center">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                      {idx + 1}
                    </td>

                    {/* SRN */}
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={student.srn}
                        onChange={(e) => handleStudentFieldChange(idx, 'srn', e.target.value)}
                        className="w-32 px-2 py-1 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 uppercase"
                      />
                    </td>

                    {/* Name */}
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={student.name}
                        onChange={(e) => handleStudentFieldChange(idx, 'name', e.target.value)}
                        className="w-full min-w-[200px] px-2 py-1 bg-white border border-slate-200 rounded-lg font-semibold text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 uppercase"
                      />
                    </td>

                    {/* DOB */}
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={student.dob}
                        onChange={(e) => handleStudentFieldChange(idx, 'dob', e.target.value)}
                        placeholder="DD/MM/YYYY"
                        className="w-28 px-2 py-1 bg-amber-50/50 border border-amber-200 rounded-lg font-mono font-bold text-amber-900 text-xs focus:ring-1 focus:ring-amber-500"
                        title="Student login password is set to this Date of Birth"
                      />
                    </td>

                    {/* Division */}
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="text"
                        value={student.section}
                        onChange={(e) => handleStudentFieldChange(idx, 'section', e.target.value.toUpperCase())}
                        className="w-10 px-1 py-1 text-center bg-white border border-slate-200 rounded-lg font-bold text-slate-700 text-xs uppercase"
                      />
                    </td>

                    {/* Email */}
                    <td className="py-2.5 px-3">
                      <span className="font-mono text-[11px] text-slate-500">
                        {student.email}
                      </span>
                    </td>

                    {/* Status Badge */}
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      {student.alreadyExists ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Already in DB
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Ready to Add
                        </span>
                      )}
                    </td>

                    {/* Remove Row */}
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveStudent(idx)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        title="Exclude this student"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Step 3: Final Submit Enrollment */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-600" />
              <span>
                Passwords will be encrypted using bcrypt with the student's <strong>Date of Birth</strong>.
              </span>
            </div>

            <button
              type="button"
              onClick={handleBulkEnroll}
              disabled={isEnrolling || extractedStudents.length === 0}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50"
            >
              {isEnrolling ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Enrolling Students to Database...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Enroll All {extractedStudents.length} Students Now</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
