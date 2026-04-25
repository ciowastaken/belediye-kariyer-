// login.js

// 1) Firebase konfigürasyonu ve başlatma
const firebaseConfig = {
    apiKey: "AIzaSyALJWbNPziCXnjbgAwbGxpeRafO0O29fy4",
    authDomain: "belediye-kariyer-project.firebaseapp.com",
    projectId: "belediye-kariyer-project",
    storageBucket: "belediye-kariyer-project.firebasestorage.app",
    messagingSenderId: "1018107908919",
    appId: "1:1018108919:web:fe4bd3b833e345a69d80b2",
    measurementId: "G-NZN8NGWDT7"
  };
  firebase.initializeApp(firebaseConfig);
  
  const auth = firebase.auth();
  const db   = firebase.firestore();
  
  // ekran mesajlarını gösterir
  function showMessage(message, type = 'info') {
    const el = document.getElementById('generalErrorMessage');
    el.textContent = message;
    el.className = `general-message ${type === 'danger' ? 'danger' : 'success'}`;
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 5000);
  }
  
  // kullanıcının admin olup olmadığını kontrol eder
  async function isAdminUser(user) {
    try {
      const snap = await db.collection('users').doc(user.uid).get();
      return snap.exists && snap.data().isAdmin === true;
    } catch {
      return false;
    }
  }
  
  // 2) Oturum durumu değiştiğinde uygun sayfaya yönlendir
  auth.onAuthStateChanged(async user => {
    if (!user) return;
    const page = window.location.pathname.split('/').pop();
    if (['', 'index.html', 'login.html'].includes(page)) {
      if (await isAdminUser(user)) {
        window.location = 'admin_panel.html';
      } else {
        window.location = 'anasayfa.html';
      }
    }
  });
  
  document.addEventListener('DOMContentLoaded', () => {
    const mainLoginForm       = document.getElementById('mainLoginForm');
    const adminLoginFormModal = document.getElementById('adminLoginFormModal');
    const registerForm        = document.getElementById('registerForm');
    const showAdminBtn        = document.getElementById('showAdminLoginModalBtn');
    const showRegisterBtn     = document.getElementById('showRegisterModalBtn');
    const adminModalEl        = document.getElementById('adminLoginModal');
    const registerModalEl     = document.getElementById('registerModal');
  
    // modal açma butonları
    showAdminBtn?.addEventListener('click', () => new bootstrap.Modal(adminModalEl).show());
    showRegisterBtn?.addEventListener('click', () => new bootstrap.Modal(registerModalEl).show());
  
    // 3a) Kullanıcı girişi
    mainLoginForm?.addEventListener('submit', async e => {
      e.preventDefault();
      const email = document.getElementById('userEmail').value;
      const pass  = document.getElementById('userPassword').value;
      try {
        await auth.signInWithEmailAndPassword(email, pass);
      } catch {
        showMessage('Giriş başarısız: E-posta veya şifre hatalı.', 'danger');
      }
    });
  
    // 3b) Admin girişi
    adminLoginFormModal?.addEventListener('submit', async e => {
      e.preventDefault();
      const email = document.getElementById('adminModalEmail').value;
      const pass  = document.getElementById('adminModalPassword').value;
      try {
        await auth.signInWithEmailAndPassword(email, pass);
      } catch {
        showMessage('Yetkili girişi başarısız: Bilgileri kontrol edin.', 'danger');
      }
    });
  
    // 4) Yeni üyelik
    registerForm?.addEventListener('submit', async e => {
      e.preventDefault();
      const name     = document.getElementById('registerName').value;
      const surname  = document.getElementById('registerSurname').value;
      const phone    = document.getElementById('registerPhone').value;
      const address  = document.getElementById('registerAddress').value;
      const email    = document.getElementById('registerEmail').value;
      const pass     = document.getElementById('registerPassword').value;
      const passConf = document.getElementById('registerPasswordConfirm').value;
  
      if (pass !== passConf) {
        showMessage('Şifreler eşleşmiyor!', 'danger');
        return;
      }
      try {
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        await db.collection('users').doc(cred.user.uid).set({
          uid: cred.user.uid,
          email, name, surname, phone, address,
          isAdmin: false,
          kayit_tarihi: firebase.firestore.FieldValue.serverTimestamp()
        });
        showMessage('Üyelik oluşturuldu! Giriş yapabilirsiniz.', 'success');
        bootstrap.Modal.getInstance(registerModalEl).hide();
        registerForm.reset();
      } catch (err) {
        const code = err.code || '';
        if (code.includes('email-already-in-use'))
          showMessage('Bu e-posta zaten kullanımda.', 'danger');
        else if (code.includes('weak-password'))
          showMessage('Şifre en az 6 karakter olmalı.', 'danger');
        else
          showMessage('Kayıt hatası: ' + err.message, 'danger');
      }
    });
  
    // 5) Şifremi unuttum formunu göster
    document.getElementById('forgot-password-link')?.addEventListener('click', e => {
      e.preventDefault();
      document.getElementById('reset-password-container').style.display = 'block';
    });
  
    // 6) Şifre sıfırlama e-posta gönder
    document.getElementById('reset-password-btn')?.addEventListener('click', async () => {
      const email = document.getElementById('reset-email').value.trim();
      const out   = document.getElementById('reset-message');
      out.textContent = '';
      if (!email) {
        out.className = 'text-danger';
        out.textContent = 'Lütfen bir e-posta girin.';
        return;
      }
      try {
        await auth.sendPasswordResetEmail(email);
        out.className = 'text-success';
        out.textContent = 'Mail gönderildi. Gelen kutunuzu kontrol edin.';
      } catch (err) {
        out.className = 'text-danger';
        out.textContent = 'Hata: ' + err.message;
      }
    });
  });
  