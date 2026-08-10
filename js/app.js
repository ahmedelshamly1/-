/* =========================
   STORAGE
========================= */
function getStudents() { return JSON.parse(localStorage.getItem("students")) || []; }
function saveStudents(data) { localStorage.setItem("students", JSON.stringify(data)); }

function getAttendance() { return JSON.parse(localStorage.getItem("attendance")) || []; }
function saveAttendance(data) { localStorage.setItem("attendance", JSON.stringify(data)); }

function getPayments() { return JSON.parse(localStorage.getItem("payments")) || []; }
function savePayments(data) { localStorage.setItem("payments", JSON.stringify(data)); }

/* =========================
   HELPERS & EXPORT
========================= */
function getToday() { return new Date().toISOString().split("T")[0]; }

function openWhatsApp(phone) {
  if (!phone) return;
  phone = phone.replace(/\D/g, "");
  if (phone.startsWith("0")) phone = "20" + phone.substring(1);
  window.open(`https://wa.me/${phone}`, "_blank");
}

function exportExcel(tableId, filename) {
  let table = document.getElementById(tableId);
  if (!table) return alert("الجدول غير موجود");
  let wb = XLSX.utils.table_to_book(table, {sheet: "Sheet1"});
  XLSX.writeFile(wb, filename);
}

function filterTable(inputId, tableId, cols) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.addEventListener("input", function () {
    let value = this.value.toLowerCase();
    let rows = document.querySelectorAll(`#${tableId} tr`);
    rows.forEach((row, i) => {
      if (i === 0) return; // تخطي الرأس
      let match = cols.some(c => row.cells[c]?.innerText.toLowerCase().includes(value));
      row.style.display = match ? "" : "none";
    });
  });
}

/* =========================
   REGISTER STUDENT FIX
========================= */
const registerForm = document.getElementById("registerForm");
if(registerForm) {
  registerForm.addEventListener("submit", function(e) {
    e.preventDefault();
    let name = document.getElementById("name").value.trim();
    let phone = document.getElementById("phone").value.trim();
    let code = document.getElementById("code").value.trim();
    let grade = document.getElementById("grade").value;

    if(!name || !code || !grade) {
      alert("يرجى إكمال البيانات الأساسية!");
      return;
    }

    let students = getStudents();
    if(students.some(s => s.code === code)) {
      alert("هذا الكود مسجل مسبقاً!");
      return;
    }

    students.push({name, phone, code, grade});
    saveStudents(students);
    alert("تم التسجيل بنجاح!");

    let qrDiv = document.getElementById("qrcode");
    qrDiv.innerHTML = "";
    new QRCode(qrDiv, { text: code, width: 128, height: 128 });
    
    // مسح الحقول
    document.getElementById("name").value = "";
    document.getElementById("phone").value = "";
    document.getElementById("code").value = "";
    document.getElementById("grade").value = "";
  });
}

const btnDownloadPdf = document.getElementById("downloadPdf");
if(btnDownloadPdf) {
  btnDownloadPdf.addEventListener("click", function() {
    let canvas = document.querySelector("#qrcode canvas");
    if(!canvas) return alert("قم بتسجيل طالب أولاً لإنشاء QR");
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    let img = canvas.toDataURL("image/png");
    
    doc.text("Student QR Code", 80, 20);
    doc.addImage(img, "PNG", 60, 40, 90, 90);
    doc.save(`student_qr.pdf`);
  });
}

/* =========================
   STUDENTS LIST
========================= */
function loadStudents() {
  let table = document.getElementById("studentsTable");
  if (!table) return;

  let students = getStudents();
  let payments = getPayments();
  let filter = document.getElementById("filterGrade")?.value;

  table.innerHTML = `<tr><th>الاسم</th><th>الكود</th><th>الصف</th><th>QR</th><th>الدفع</th><th>واتساب</th><th>حذف</th></tr>`;

  students.forEach((s, i) => {
    if (filter && s.grade !== filter) return;
    let paid = payments.includes(s.code);
    let row = table.insertRow();
    
    row.innerHTML = `
      <td><span style="cursor:pointer;color:#2a5298;font-weight:bold" onclick="openStudentCard(${i})">${s.name}</span></td>
      <td>${s.code}</td>
      <td>${s.grade}</td>
      <td><div id="qr-${s.code}"></div></td>
      <td><span class="badge ${paid ? 'bg-success' : 'bg-danger'}">${paid ? "مدفوع" : "غير مدفوع"}</span></td>
      <td><button class="btn btn-success btn-sm" onclick="openWhatsApp('${s.phone}')">واتس</button></td>
      <td><button class="btn btn-danger btn-sm" onclick="deleteStudent(${i})">حذف</button></td>
    `;
    let qr = document.getElementById(`qr-${s.code}`);
    if (qr) new QRCode(qr, { text: s.code, width: 60, height: 60 });
  });
}

function deleteStudent(i) {
  if(!confirm("هل أنت متأكد من الحذف؟")) return;
  let students = getStudents();
  let payments = getPayments();
  let attendance = getAttendance();

  let code = students[i].code;
  students.splice(i, 1);
  payments = payments.filter(p => p !== code);
  attendance = attendance.filter(a => a.code !== code);

  saveStudents(students);
  savePayments(payments);
  saveAttendance(attendance);

  loadStudents();
}

/* =========================
   PAYMENTS
========================= */
function payStudent(code) {
  let payments = getPayments();
  if (!payments.includes(code)) {
    payments.push(code);
    savePayments(payments);
    loadPayments();
  }
}

function loadPayments() {
  let table = document.getElementById("paymentsTable");
  if (!table) return;

  let students = getStudents();
  let payments = getPayments();
  let filter = document.getElementById("filterGrade")?.value;

  table.innerHTML = `<tr><th>الاسم</th><th>الكود</th><th>الصف</th><th>الحالة</th><th>تحصيل</th></tr>`;

  students.forEach(s => {
    if (filter && s.grade !== filter) return;
    let paid = payments.includes(s.code);
    let row = table.insertRow();

    row.innerHTML = `
      <td>${s.name}</td>
      <td>${s.code}</td>
      <td>${s.grade}</td>
      <td><span class="badge ${paid ? 'bg-success' : 'bg-danger'}">${paid ? "مدفوع" : "غير مدفوع"}</span></td>
      <td>
        <button class="btn btn-sm ${paid ? 'btn-secondary' : 'btn-primary'}" onclick="payStudent('${s.code}')" ${paid ? 'disabled' : ''}>
          ${paid ? "تم التحصيل" : "تحصيل"}
        </button>
      </td>
    `;
  });
}

/* =========================
   ATTENDANCE & SCANNER (مع إضافة صوت القراءة)
========================= */

// دالة لتوليد صوت "بيب" عند نجاح المسح
function playBeep() {
  try {
    let audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    let oscillator = audioCtx.createOscillator();
    let gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = "square"; // نوع النغمة تشبه أجهزة الباركود
    oscillator.frequency.value = 850; // تردد الصوت
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime); // مستوى الصوت
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.1); // مدة الصوت (جزء من الثانية)
  } catch (e) {
    console.log("الصوت غير مدعوم في هذا المتصفح");
  }
}

function registerAttendance(code) {
  let students = getStudents();
  let attendance = getAttendance();

  let student = students.find(s => s.code === code);
  if (!student) return alert("❌ الطالب غير موجود بالنظام");

  let today = getToday();
  let exists = attendance.some(a => a.code === code && a.date === today);
  if (exists) return alert("⚠ تم تسجيل حضور هذا الطالب اليوم بالفعل");

  attendance.push({
    name: student.name,
    code: student.code,
    grade: student.grade,
    date: today,
    time: new Date().toLocaleTimeString('ar-EG')
  });

  saveAttendance(attendance);
  alert(`✅ تم تسجيل حضور: ${student.name}`);
  loadAttendance();
}

function manualAttendance() {
  let code = document.getElementById("manualCode").value.trim();
  if(!code) return alert("يرجى إدخال الكود");
  registerAttendance(code);
  document.getElementById("manualCode").value = "";
}

function startScanner() {
  const html5QrCode = new Html5Qrcode("reader");
  html5QrCode.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: { width: 250, height: 250 } },
    (decodedText) => {
      playBeep(); // 🔊 تشغيل الصوت فور التقاط الباركود
      registerAttendance(decodedText);
      html5QrCode.stop().then(() => {
        document.getElementById("reader").innerHTML = "تم التسجيل بنجاح، يمكنك تشغيل الماسح مرة أخرى.";
      });
    },
    (errorMessage) => { /* تجاهل أخطاء عدم العثور على باركود أثناء البحث */ }
  ).catch(err => alert("حدث خطأ في الوصول للكاميرا."));
}

function loadAttendance() {
  let table = document.getElementById("attendanceTable");
  if (!table) return;

  let attendance = getAttendance();
  let today = getToday();

  table.innerHTML = `<tr><th>الاسم</th><th>الكود</th><th>الصف</th><th>التاريخ</th><th>الوقت</th></tr>`;

  attendance.filter(a => a.date === today).forEach(a => {
    let row = table.insertRow();
    row.innerHTML = `<td>${a.name}</td><td>${a.code}</td><td>${a.grade}</td><td>${a.date}</td><td>${a.time}</td>`;
  });
}

/* =========================
   ABSENT
========================= */
function loadAbsent() {
  let table = document.getElementById("absentTable");
  if (!table) return;

  let students = getStudents();
  let attendance = getAttendance();
  let today = getToday();
  let filter = document.getElementById("filterGrade")?.value;

  let present = attendance.filter(a => a.date === today).map(a => a.code);

  table.innerHTML = `<tr><th>الاسم</th><th>الكود</th><th>الصف</th></tr>`;

  students.forEach(s => {
    if (filter && s.grade !== filter) return;
    if (!present.includes(s.code)) {
      let row = table.insertRow();
      row.innerHTML = `<td>${s.name}</td><td>${s.code}</td><td>${s.grade}</td>`;
    }
  });
}

/* =========================
   REPORTS
========================= */
function loadReports() {
  let table = document.getElementById("reportTable");
  if (!table) return;

  let students = getStudents();
  let payments = getPayments();
  let filter = document.getElementById("filterGrade")?.value;

  table.innerHTML = `<tr><th>الاسم</th><th>الكود</th><th>الصف</th><th>حالة الدفع</th></tr>`;

  students.forEach(s => {
    if (filter && s.grade !== filter) return;
    let paid = payments.includes(s.code);
    let row = table.insertRow();
    row.innerHTML = `<td>${s.name}</td><td>${s.code}</td><td>${s.grade}</td><td>${paid ? "مدفوع" : "غير مدفوع"}</td>`;
  });
}

/* =========================
   STUDENT CARD FIX
========================= */
let currentStudent = null;
function openStudentCard(i) {
  let students = getStudents();
  currentStudent = students[i];

  document.getElementById("cardName").innerText = currentStudent.name;
  document.getElementById("cardCode").innerText = currentStudent.code;
  document.getElementById("cardPhone").innerText = currentStudent.phone;

  let qr = document.getElementById("cardQR");
  qr.innerHTML = "";
  new QRCode(qr, { text: currentStudent.code, width: 150, height: 150 });

  let modal = new bootstrap.Modal(document.getElementById("studentModal"));
  modal.show();
}

function downloadCardPDF() {
  if (!currentStudent) return alert("No student selected");

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text("Student Card", 105, 20, { align: "center" });
  doc.setFontSize(12);
  doc.text(`Name: ${currentStudent.name}`, 20, 40);
  doc.text(`Code: ${currentStudent.code}`, 20, 50);
  doc.text(`Phone: ${currentStudent.phone}`, 20, 60);

  let canvas = document.querySelector("#cardQR canvas");
  if (!canvas) return alert("QR not ready");

  let img = canvas.toDataURL("image/png");
  doc.addImage(img, "PNG", 60, 80, 90, 90);
  doc.save(`student-${currentStudent.code}.pdf`);
}

/* =========================
   INIT - FIXED ERRORS
========================= */
window.onload = function () {
  if(document.getElementById("studentsTable")) loadStudents();
  if(document.getElementById("paymentsTable")) loadPayments();
  if(document.getElementById("attendanceTable")) loadAttendance();
  if(document.getElementById("absentTable")) loadAbsent();
  if(document.getElementById("reportTable")) loadReports();

  if(document.getElementById("searchStudent")) filterTable("searchStudent", "studentsTable", [0,1]);
  if(document.getElementById("searchPayment")) filterTable("searchPayment", "paymentsTable", [0,1]);
  if(document.getElementById("searchReport")) filterTable("searchReport", "reportTable", [0,1]);
};