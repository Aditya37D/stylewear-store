const products = [
 {id:1,name:"Kaos Wrangler Sahara",category:"Kaos",price:100000,size:"Konfirmasi ukuran",condition:"Cek kondisi",desc:"Kaos warna abu-abu gelap dengan grafis Wrangler Sahara dan ilustrasi jeep.",image:"images/produk-1.jpg"},
 {id:2,name:"Kaos Donald Duck",category:"Kaos",price:95000,size:"Konfirmasi ukuran",condition:"Cek kondisi",desc:"Kaos putih dengan gambar karakter Donald Duck di bagian depan.",image:"images/produk-2.jpg"},
 {id:3,name:"Kaos Cat Hoodie",category:"Kaos",price:105000,size:"Konfirmasi ukuran",condition:"Cek kondisi",desc:"Kaos putih dengan ilustrasi kucing mengenakan hoodie.",image:"images/produk-3.jpg"},
 {id:4,name:"Kaos Quiksilver",category:"Kaos",price:110000,size:"Konfirmasi ukuran",condition:"Cek kondisi",desc:"Kaos warna biru navy dengan logo Quiksilver kecil di bagian depan.",image:"images/produk-4.jpg"}
];
let cart = [];
const rupiah = value => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(value);
const productGrid = document.getElementById("product-grid");
const checkoutOverlay = document.getElementById("checkout-overlay");
const checkoutForm = document.getElementById("checkout-form");
const checkoutStatus = document.getElementById("checkout-status");

function renderProducts(category="Semua"){
 const shown = category==="Semua" ? products : products.filter(p=>p.category===category);
 productGrid.innerHTML = shown.map(p=>`<article class="product-card"><div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="condition-tag">${p.condition}</span></div><div class="product-info"><div class="product-meta"><span>${p.category}</span><span>Ukuran: ${p.size}</span></div><h3>${p.name}</h3><p class="product-desc">${p.desc}</p><div class="product-bottom"><span class="price">${rupiah(p.price)}</span><button class="add-button" data-add="${p.id}">+ Keranjang</button></div></div></article>`).join("");
}
document.querySelectorAll(".filter").forEach(button=>button.addEventListener("click",()=>{
 document.querySelectorAll(".filter").forEach(b=>b.classList.remove("active"));
 button.classList.add("active");renderProducts(button.dataset.category);
}));
function renderCart(){
 document.getElementById("cart-count").textContent=cart.reduce((sum,item)=>sum+item.qty,0);
 document.getElementById("cart-total").textContent=rupiah(cart.reduce((sum,item)=>sum+item.price*item.qty,0));
 const container=document.getElementById("cart-items");
 if(!cart.length){container.innerHTML='<p class="empty-cart">Keranjang masih kosong.</p>';return;}
 container.innerHTML=cart.map(item=>`<div class="cart-item"><img src="${item.image}" alt=""><div><h4>${item.name}</h4><p>${rupiah(item.price)}</p><div class="quantity"><button data-change="${item.id}" data-delta="-1">−</button><span>${item.qty}</span><button data-change="${item.id}" data-delta="1">+</button></div></div><button class="remove-item" data-remove="${item.id}">Hapus</button></div>`).join("");
}
productGrid.addEventListener("click",event=>{
 const button=event.target.closest("[data-add]");if(!button)return;
 const product=products.find(p=>p.id===Number(button.dataset.add));const found=cart.find(p=>p.id===product.id);
 if(found)found.qty++;else cart.push({...product,qty:1});renderCart();
 button.textContent="Ditambahkan ✓";setTimeout(()=>button.textContent="+ Keranjang",1000);
});
document.getElementById("cart-items").addEventListener("click",event=>{
 const change=event.target.closest("[data-change]");const remove=event.target.closest("[data-remove]");
 if(change){const item=cart.find(p=>p.id===Number(change.dataset.change));item.qty+=Number(change.dataset.delta);if(item.qty<=0)cart=cart.filter(p=>p.id!==item.id);}
 if(remove)cart=cart.filter(p=>p.id!==Number(remove.dataset.remove));renderCart();
});
const panel=document.getElementById("cart-panel"),overlay=document.getElementById("cart-overlay");
function toggleCart(open){panel.classList.toggle("open",open);overlay.classList.toggle("show",open);}
function toggleCheckout(open){checkoutOverlay.classList.toggle("show",open);if(open)renderCheckoutSummary();}
function renderCheckoutSummary(){
 document.getElementById("checkout-summary").innerHTML=cart.map(item=>`<div class="checkout-line"><span>${escapeHTML(item.name)} × ${item.qty}</span><strong>${rupiah(item.price*item.qty)}</strong></div>`).join("")+`<div class="checkout-grand-total"><span>Total pesanan</span><strong>${rupiah(cart.reduce((sum,item)=>sum+item.price*item.qty,0))}</strong></div>`;
}
document.getElementById("cart-toggle").addEventListener("click",()=>toggleCart(true));
document.getElementById("cart-close").addEventListener("click",()=>toggleCart(false));
overlay.addEventListener("click",()=>toggleCart(false));
document.getElementById("checkout-button").addEventListener("click",()=>{
 if(!cart.length){alert("Keranjang masih kosong. Pilih produk terlebih dahulu.");return;}
 toggleCart(false);checkoutStatus.textContent="";checkoutStatus.className="checkout-status";const orderButton=document.getElementById("place-order-button");orderButton.disabled=false;orderButton.textContent="Buat pesanan";toggleCheckout(true);
});
document.getElementById("checkout-close").addEventListener("click",()=>toggleCheckout(false));
checkoutOverlay.addEventListener("click",event=>{if(event.target===checkoutOverlay)toggleCheckout(false);});

checkoutForm.addEventListener("submit",async event=>{
 event.preventDefault();
 if(!cart.length){checkoutStatus.textContent="Keranjang kosong. Silakan pilih produk kembali.";return;}
 const config=window.SUPABASE_CONFIG||{};
 if(!config.url||!config.anonKey||config.url.includes("PASTE_")||config.anonKey.includes("PASTE_")){
  checkoutStatus.textContent="Database belum dihubungkan. Admin perlu mengisi Project URL dan anon key Supabase terlebih dahulu.";
  return;
 }
 const button=document.getElementById("place-order-button");
 button.disabled=true;button.textContent="Menyimpan pesanan...";
 checkoutStatus.className="checkout-status";checkoutStatus.textContent="Mengirim pesanan ke database...";
 const payload={
  p_customer_name:document.getElementById("customer-name").value.trim(),
  p_customer_phone:document.getElementById("customer-phone").value.trim(),
  p_customer_address:document.getElementById("customer-address").value.trim(),
  p_payment_method:document.getElementById("payment-method").value,
  p_items:cart.map(item=>({product_id:item.id,quantity:item.qty}))
 };
 try{
  const response=await fetch(config.url.replace(/\/$/,"")+"/rest/v1/rpc/create_stylewear_order",{
   method:"POST",
   headers:{"Content-Type":"application/json","apikey":config.anonKey,"Authorization":"Bearer "+config.anonKey},
   body:JSON.stringify(payload)
  });
  const result=await response.json();
  if(!response.ok)throw new Error(result.message||result.details||"Pesanan gagal disimpan.");
  checkoutStatus.className="checkout-status success";
  checkoutStatus.textContent="Pesanan berhasil disimpan! Nomor pesanan: "+result.order_code+". Total: "+rupiah(result.total)+". Status: "+result.status+".";
  cart=[];renderCart();checkoutForm.reset();
  button.textContent="Pesanan tersimpan";
 }catch(error){
  checkoutStatus.className="checkout-status error";
  checkoutStatus.textContent="Gagal menyimpan pesanan: "+error.message;
  button.disabled=false;button.textContent="Coba buat pesanan lagi";
 }
});

function escapeHTML(value){return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
async function loadReviews(){
 const list=document.getElementById("review-list");
 const config=window.SUPABASE_CONFIG||{};
 if(!config.url||!config.anonKey){list.innerHTML='<p class="empty-reviews">Ulasan belum tersedia.</p>';return;}
 try{
  const response=await fetch((config.url.endsWith("/")?config.url.slice(0,-1):config.url)+"/rest/v1/reviews?select=id,display_name,rating,message,created_at&order=created_at.desc&limit=30",{headers:{"apikey":config.anonKey,"Authorization":"Bearer "+config.anonKey}});
  if(!response.ok)throw new Error("Gagal memuat ulasan.");
  const reviews=await response.json();
  list.innerHTML=reviews.length?reviews.map(r=>`<article class="review-card"><strong>${escapeHTML(r.display_name)}</strong><div class="stars">${"★".repeat(r.rating)}${"☆".repeat(5-r.rating)}</div><p>${escapeHTML(r.message)}</p><small>${new Date(r.created_at).toLocaleDateString("id-ID")}</small></article>`).join(""):'<p class="empty-reviews">Belum ada ulasan. Jadilah yang pertama memberikan masukan.</p>';
 }catch(error){list.innerHTML='<p class="empty-reviews">Ulasan belum dapat dimuat. Coba muat ulang halaman.</p>';}
}
document.getElementById("review-form").addEventListener("submit",async event=>{
 event.preventDefault();
 const form=event.currentTarget,button=form.querySelector("button[type=submit]"),config=window.SUPABASE_CONFIG||{};
 const review={display_name:document.getElementById("review-name").value.trim(),rating:Number(document.getElementById("review-rating").value),message:document.getElementById("review-message").value.trim()};
 button.disabled=true;button.textContent="Mengirim...";
 try{
  const response=await fetch((config.url.endsWith("/")?config.url.slice(0,-1):config.url)+"/rest/v1/reviews",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal","apikey":config.anonKey,"Authorization":"Bearer "+config.anonKey},body:JSON.stringify(review)});
  if(!response.ok){const err=await response.json();throw new Error(err.message||"Ulasan gagal dikirim.");}
  form.reset();await loadReviews();alert("Terima kasih! Ulasan berhasil dikirim dan bisa dilihat pengunjung lain.");
 }catch(error){alert("Ulasan gagal dikirim: "+error.message);}
 finally{button.disabled=false;button.textContent="Kirim ulasan";}
});
renderProducts();renderCart();loadReviews();
