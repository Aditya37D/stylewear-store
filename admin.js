const cfg=window.SUPABASE_CONFIG||{};
const $=id=>document.getElementById(id);
let accessToken=null;
const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n||0);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(path,options={}){
 const response=await fetch((cfg.url.endsWith("/")?cfg.url.slice(0,-1):cfg.url)+path,{...options,headers:{apikey:cfg.anonKey,Authorization:"Bearer "+accessToken,"Content-Type":"application/json",...(options.headers||{})}});
 const data=response.status===204?null:await response.json().catch(()=>null);
 if(!response.ok)throw new Error(data?.message||data?.msg||"Permintaan gagal.");
 return data;
}
function showDashboard(show){$("login-view").classList.toggle("hidden",show);$("dashboard-view").classList.toggle("hidden",!show);$("logout-button").classList.toggle("hidden",!show);}
$("login-form").addEventListener("submit",async e=>{
 e.preventDefault();const button=$("login-submit");button.disabled=true;button.textContent="Memeriksa...";
 $("login-message").textContent="";
 try{
  if(!cfg.url||!cfg.anonKey||cfg.url.includes("PASTE_"))throw new Error("Konfigurasi Supabase belum diisi.");
  const login=await fetch((cfg.url.endsWith("/")?cfg.url.slice(0,-1):cfg.url)+"/auth/v1/token?grant_type=password",{method:"POST",headers:{"Content-Type":"application/json",apikey:cfg.anonKey},body:JSON.stringify({email:$("login-email").value.trim(),password:$("login-password").value})});
  const session=await login.json();if(!login.ok)throw new Error(session.msg||session.message||"Email atau password salah.");
  accessToken=session.access_token;
  await api("/rest/v1/rpc/stylewear_admin_is_authorized",{method:"POST",body:"{}"}).then(ok=>{if(ok!==true)throw new Error("Akun ini belum diberi akses admin. Tambahkan UID akun ke tabel stylewear_admins.");});
  showDashboard(true);await loadDashboard();
 }catch(err){accessToken=null;$("login-message").textContent=err.message;}
 finally{button.disabled=false;button.textContent="Masuk ke Dashboard";}
});
$("logout-button").addEventListener("click",()=>{accessToken=null;showDashboard(false);$("login-form").reset();});
$("refresh-button").addEventListener("click",loadDashboard);
async function loadDashboard(){
 $("orders-container").innerHTML='<p class="muted">Memuat pesanan...</p>';
 $("reviews-container").innerHTML='<p class="muted">Memuat ulasan...</p>';
 try{
  const orders=await api("/rest/v1/rpc/stylewear_admin_list_orders",{method:"POST",body:"{}"});
  $("stat-orders").textContent=orders.length;
  $("stat-pending").textContent=orders.filter(o=>o.status==="Menunggu konfirmasi").length;
  $("stat-sales").textContent=money(orders.reduce((s,o)=>s+Number(o.total),0));
  $("orders-container").innerHTML=orders.length?orders.map(order=>`<article class="order-card">
   <div class="order-head"><div><strong>${esc(order.order_code)}</strong><small>${new Date(order.created_at).toLocaleString("id-ID")}</small></div><strong>${money(order.total)}</strong></div>
   <div class="customer-grid"><div><b>Pelanggan</b><span>${esc(order.customer_name)}</span></div><div><b>Nomor HP</b><a href="https://wa.me/${esc(order.customer_phone.replace(/[^0-9]/g,""))}" target="_blank" rel="noopener">${esc(order.customer_phone)}</a></div><div class="address"><b>Alamat</b><span>${esc(order.customer_address)}</span></div><div><b>Pembayaran</b><span>${order.payment_method==="COD"?"COD":"Transfer manual"}</span></div></div>
   <div class="order-items"><b>Rincian produk</b>${(order.items||[]).map(i=>`<div>${esc(i.product_name)} × ${i.quantity} <span>${money(i.subtotal)}</span></div>`).join("")}</div>
   <div class="status-row"><label>Status pesanan<select data-order-status="${esc(order.id)}"><option ${order.status==="Menunggu konfirmasi"?"selected":""}>Menunggu konfirmasi</option><option ${order.status==="Diproses"?"selected":""}>Diproses</option><option ${order.status==="Dikirim"?"selected":""}>Dikirim</option><option ${order.status==="Selesai"?"selected":""}>Selesai</option><option ${order.status==="Dibatalkan"?"selected":""}>Dibatalkan</option></select></label><button class="button primary small" data-save-status="${esc(order.id)}">Simpan status</button></div>
  </article>`).join(""):'<p class="muted">Belum ada pesanan masuk.</p>';
  const reviews=await api("/rest/v1/reviews?select=id,display_name,rating,message,created_at&order=created_at.desc",{method:"GET"});
  $("stat-reviews").textContent=reviews.length;
  $("reviews-container").innerHTML=reviews.length?reviews.map(r=>`<article class="review-admin-card"><div><strong>${esc(r.display_name)}</strong><span class="stars">${"★".repeat(r.rating)}${"☆".repeat(5-r.rating)}</span><small>${new Date(r.created_at).toLocaleString("id-ID")}</small><p>${esc(r.message)}</p></div><button class="button danger small" data-delete-review="${r.id}">Hapus</button></article>`).join(""):'<p class="muted">Belum ada ulasan.</p>';
 }catch(err){$("orders-container").innerHTML='<p class="error">'+esc(err.message)+'</p>';$("reviews-container").innerHTML='<p class="muted">Tidak dapat memuat ulasan.</p>';}
}
$("orders-container").addEventListener("click",async e=>{
 const btn=e.target.closest("[data-save-status]");if(!btn)return;
 const id=btn.dataset.saveStatus,status=document.querySelector('[data-order-status="'+CSS.escape(id)+'"]').value;
 btn.disabled=true;btn.textContent="Menyimpan...";
 try{await api("/rest/v1/rpc/stylewear_admin_update_order_status",{method:"POST",body:JSON.stringify({p_order_id:id,p_status:status})});await loadDashboard();}
 catch(err){alert(err.message);btn.disabled=false;btn.textContent="Simpan status";}
});
$("reviews-container").addEventListener("click",async e=>{
 const btn=e.target.closest("[data-delete-review]");if(!btn)return;
 if(!confirm("Hapus ulasan ini?"))return;
 btn.disabled=true;
 try{await api("/rest/v1/rpc/stylewear_admin_delete_review",{method:"POST",body:JSON.stringify({p_review_id:Number(btn.dataset.deleteReview)})});await loadDashboard();}
 catch(err){alert(err.message);btn.disabled=false;}
});
showDashboard(false);
