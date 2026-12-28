// DEZXKYU Store frontend.
// Isi URL dan publishable/anon key dari Supabase Dashboard > Project Settings > API.
// Jangan pernah menaruh service_role key, secret key, atau Telegram token di file ini.
const SUPABASE_URL = "https://lwhdrzweoxhlervrascu.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_1REvXxGnryD5_vE2CMfnAw_JlBK7zyA";

const hasConfig =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL) &&
  SUPABASE_ANON_KEY.length > 20 &&
  !SUPABASE_URL.includes("YOUR_PROJECT_REF") &&
  !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");

const dbReady = hasConfig && !!window.supabase?.createClient;
const db = dbReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

let isSignup = false, selectedProduct = null, currentUser = null, isAdmin = false, adminProducts = [];
const $ = id => document.getElementById(id);
$("year").textContent = new Date().getFullYear();

function show(id) { const d = $(id); if (d && !d.open) d.showModal(); }
function closeDialogs() { document.querySelectorAll("dialog[open]").forEach(d => d.close()); }
function notice(id, message) { const el = $(id); if (el) el.textContent = message; }
function setAuthMode(signup) {
  isSignup = signup;
  $("authTitle").textContent = signup ? "Buat akun DEZXKYU" : "Masuk ke DEZXKYU";
  $("authSubmit").textContent = signup ? "Daftar" : "Masuk";
  $("authSwitch").innerHTML = signup
    ? 'Sudah punya akun? <a href="#" id="toggleAuth">Masuk</a>'
    : 'Belum punya akun? <a href="#" id="toggleAuth">Daftar</a>';
}
function openAuth() {
  if (!db) { alert("Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY di app.js, lalu deploy ulang."); return; }
  notice("authNotice", "");
  show("authDialog");
}
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", closeDialogs));
$("loginTop").addEventListener("click", openAuth);
$("loginMain").addEventListener("click", openAuth);
$("authSwitch").addEventListener("click", e => {
  if (e.target?.id === "toggleAuth") { e.preventDefault(); setAuthMode(!isSignup); }
});
$("authSubmit").addEventListener("click", async () => {
  if (!db) return;
  const email = $("email").value.trim(), password = $("password").value;
  if (!email || password.length < 8) { notice("authNotice", "Isi email dan password minimal 8 karakter."); return; }
  const button = $("authSubmit"); button.disabled = true; notice("authNotice", "Memproses...");
  try {
    const result = isSignup ? await db.auth.signUp({email,password}) : await db.auth.signInWithPassword({email,password});
    if (result.error) throw result.error;
    if (isSignup && !result.data.session) notice("authNotice", "Pendaftaran berhasil. Cek email untuk verifikasi, lalu masuk kembali.");
    else { currentUser = result.data.user; await refreshRole(); notice("authNotice", "Berhasil."); setTimeout(closeDialogs,700); }
  } catch (err) { notice("authNotice", err.message || "Autentikasi gagal."); }
  finally { button.disabled = false; }
});
$("ordersBtn").addEventListener("click", async () => {
  if (!db || !currentUser) return openAuth();
  await loadOrders(); show("ordersDialog");
});
async function loadProducts() {
  if (!db) {
    $("productCount").textContent = "Belum terhubung";
    $("productGrid").innerHTML = '<div class="empty glass">Database belum terhubung. Isi konfigurasi Supabase di app.js.</div>';
    return;
  }
  const {data,error} = await db.from("products").select("id,name,description,price,category").eq("active",true).order("created_at",{ascending:false});
  if (error) { $("productCount").textContent="Gagal memuat"; $("productGrid").innerHTML=`<div class="empty glass">${escapeHtml(error.message)}</div>`; return; }
  $("productCount").textContent = `${data.length} produk`;
  if (!data.length) { $("productGrid").innerHTML='<div class="empty glass">Belum ada produk di database Supabase.</div>'; return; }
  $("productGrid").innerHTML = data.map(p => `<article class="product glass"><div class="tag">${escapeHtml(p.category||"DIGITAL PRODUCT")}</div><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description||"Produk digital DEZXKYU.")}</p><div class="price">${rupiah(p.price)}</div><button class="btn btn-primary" data-buy="${escapeHtml(p.id)}">Pesan sekarang</button></article>`).join("");
  document.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => {
    const p = data.find(x => x.id === b.dataset.buy); if (p) beginOrder(p);
  }));
}
async function refreshRole() {
  isAdmin = false;
  if (db && currentUser) {
    const {data,error} = await db.from("profiles").select("role").eq("id", currentUser.id).maybeSingle();
    isAdmin = !error && data?.role === "admin";
  }
  $("adminBtn").hidden = !isAdmin;
  $("logoutBtn").hidden = !currentUser;
  $("loginMain").hidden = !!currentUser;
  $("loginTop").textContent = currentUser ? "Akun aktif" : "Masuk";
}
function resetProductForm() {
  $("productForm").reset(); $("productId").value = ""; $("saveProduct").textContent = "Simpan produk";
}
async function loadAdminProducts() {
  if (!db || !isAdmin) return;
  const {data,error} = await db.from("products").select("id,name,description,category,price,active").order("created_at",{ascending:false});
  if (error) { notice("adminNotice",error.message); return; }
  adminProducts = data || [];
  $("adminProducts").innerHTML = adminProducts.length ? adminProducts.map(p => `<div class="admin-product"><div><b>${escapeHtml(p.name)}</b><small>${rupiah(p.price)} · ${p.active ? "Aktif" : "Nonaktif"}</small></div><div><button class="btn btn-outline" data-edit-product="${p.id}">Edit</button><button class="btn btn-outline" data-toggle-product="${p.id}">${p.active ? "Nonaktifkan" : "Aktifkan"}</button></div></div>`).join("") : "Belum ada produk.";
  document.querySelectorAll("[data-edit-product]").forEach(b => b.addEventListener("click",() => {
    const p=adminProducts.find(x=>x.id===b.dataset.editProduct); if(!p)return;
    $("productId").value=p.id; $("productName").value=p.name; $("productDescription").value=p.description||""; $("productCategory").value=p.category||""; $("productPrice").value=p.price; $("saveProduct").textContent="Simpan perubahan";
  }));
  document.querySelectorAll("[data-toggle-product]").forEach(b => b.addEventListener("click",async()=>{
    const p=adminProducts.find(x=>x.id===b.dataset.toggleProduct); if(!p)return;
    const {error}=await db.from("products").update({active:!p.active}).eq("id",p.id);
    if(error) notice("adminNotice",error.message); else {notice("adminNotice","Status produk diperbarui.");await loadAdminProducts();await loadProducts();}
  }));
}
$("adminBtn").addEventListener("click",async()=>{if(!isAdmin)return;notice("adminNotice","");resetProductForm();await loadAdminProducts();show("adminDialog");});
$("resetProduct").addEventListener("click",resetProductForm);
$("productForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!isAdmin)return;
  const id=$("productId").value;
  const payload={name:$("productName").value.trim(),description:$("productDescription").value.trim(),category:$("productCategory").value.trim()||"DIGITAL PRODUCT",price:Number($("productPrice").value),active:true};
  if(!payload.name||!Number.isFinite(payload.price)||payload.price<0){notice("adminNotice","Periksa nama dan harga produk.");return;}
  const result=id?await db.from("products").update(payload).eq("id",id):await db.from("products").insert(payload);
  if(result.error){notice("adminNotice",result.error.message);return;}
  notice("adminNotice",id?"Produk berhasil diperbarui.":"Produk berhasil ditambahkan.");resetProductForm();await loadAdminProducts();await loadProducts();
});
$("logoutBtn").addEventListener("click",async()=>{if(db)await db.auth.signOut();currentUser=null;isAdmin=false;await refreshRole();});
function beginOrder(p) {
  if (!currentUser) return openAuth();
  selectedProduct=p; $("orderTitle").textContent=p.name;
  $("orderDescription").textContent=`Total: ${rupiah(p.price)} · Pesanan menunggu pembayaran.`;
  notice("orderNotice",""); show("orderDialog");
}
$("createOrder").addEventListener("click", async () => {
  if (!db || !selectedProduct || !currentUser) return;
  const button=$("createOrder"); button.disabled=true; notice("orderNotice","Membuat pesanan...");
  try {
    const {data,error}=await db.from("orders").insert({
      user_id:currentUser.id, product_id:selectedProduct.id, amount:selectedProduct.price,
      status:"awaiting_payment", customer_note:$("orderNote").value.trim()
    }).select("id").single();
    if (error) throw error;
    notice("orderNotice",`Pesanan berhasil dibuat: ${data.id}`);
    $("orderNote").value=""; await loadOrders();
  } catch(err) { notice("orderNotice",err.message||"Pesanan gagal dibuat."); }
  finally { button.disabled=false; }
});
async function loadOrders() {
  if (!db || !currentUser) return;
  const {data,error}=await db.from("orders").select("id,amount,status,created_at,products(name)").eq("user_id",currentUser.id).order("created_at",{ascending:false});
  if(error){$("ordersList").textContent=error.message;return;}
  $("ordersList").innerHTML=data.length?data.map(o=>`<div class="order-row"><b>${escapeHtml(o.products?.name||"Produk")}</b><br>${rupiah(o.amount)} · <span>${escapeHtml(o.status)}</span><br><small>${new Date(o.created_at).toLocaleString("id-ID")}</small></div>`).join(""):"Belum ada pesanan.";
}
function rupiah(n){return new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n||0);}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
if(db){
  db.auth.getSession().then(async({data,error})=>{if(!error){currentUser=data.session?.user||null;await refreshRole();}});
  db.auth.onAuthStateChange(async(_event,session)=>{currentUser=session?.user||null;await refreshRole();});
}
loadProducts();
