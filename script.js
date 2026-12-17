const products = [
 {id:1,name:"Basic Cotton Shirt",category:"Atasan",price:65000,size:"XXXL / 4XL / 5XL",condition:"Sangat baik",desc:"Kemeja kasual dengan pilihan ukuran besar.",image:"https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=80"},
 {id:2,name:"Classic Denim",category:"Bawahan",price:85000,size:"XXXL / 4XL / 5XL",condition:"Baik",desc:"Celana denim untuk gaya harian, ukuran besar.",image:"https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=700&q=80"},
 {id:3,name:"Everyday Outer",category:"Outerwear",price:95000,size:"XXXL / 4XL / 5XL",condition:"Sangat baik",desc:"Outer simpel dengan pilihan ukuran besar.",image:"https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80"},
 {id:4,name:"Relaxed T-Shirt",category:"Atasan",price:45000,size:"XXXL / 4XL / 5XL",condition:"Baik",desc:"Kaos santai ukuran besar untuk aktivitas sehari-hari.",image:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80"},
 {id:5,name:"Straight Trousers",category:"Bawahan",price:75000,size:"XXXL / 4XL / 5XL",condition:"Baik",desc:"Celana potongan straight untuk ukuran besar.",image:"https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=80"},
 {id:6,name:"Casual Jacket",category:"Outerwear",price:110000,size:"XXXL / 4XL / 5XL",condition:"Sangat baik",desc:"Jaket kasual ukuran besar untuk tampilan berlapis.",image:"https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80"}
];
let cart = [];
const rupiah = value => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(value);
const productGrid = document.getElementById("product-grid");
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
document.getElementById("cart-toggle").addEventListener("click",()=>toggleCart(true));
document.getElementById("cart-close").addEventListener("click",()=>toggleCart(false));
overlay.addEventListener("click",()=>toggleCart(false));
document.getElementById("checkout-button").addEventListener("click",()=>{
 if(!cart.length){alert("Keranjang masih kosong. Pilih produk terlebih dahulu.");return;}
 const orderId="SW-"+Date.now().toString().slice(-7);
 const summary=cart.map(p=>p.name+" x"+p.qty).join("\n");
 const total=cart.reduce((sum,p)=>sum+p.price*p.qty,0);
 alert("SIMULASI PESANAN BERHASIL\nNomor pesanan: "+orderId+"\n\n"+summary+"\n\nTotal: "+rupiah(total)+"\n\nIni hanya simulasi, belum ada pembayaran atau pengiriman sungguhan.");
 cart=[];renderCart();toggleCart(false);
});
function loadReviews(){
 const reviews=JSON.parse(localStorage.getItem("stylewear-reviews")||"[]");
 const list=document.getElementById("review-list");
 list.innerHTML=reviews.length?reviews.map(r=>`<article class="review-card"><strong>${escapeHTML(r.name)}</strong><div class="stars">${"★".repeat(r.rating)}${"☆".repeat(5-r.rating)}</div><p>${escapeHTML(r.message)}</p></article>`).join(""):'<p class="empty-reviews">Belum ada ulasan. Jadilah yang pertama memberikan masukan.</p>';
}
function escapeHTML(value){return value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
document.getElementById("review-form").addEventListener("submit",event=>{
 event.preventDefault();
 const reviews=JSON.parse(localStorage.getItem("stylewear-reviews")||"[]");
 reviews.unshift({name:document.getElementById("review-name").value.trim(),rating:Number(document.getElementById("review-rating").value),message:document.getElementById("review-message").value.trim()});
 localStorage.setItem("stylewear-reviews",JSON.stringify(reviews.slice(0,30)));
 event.target.reset();loadReviews();alert("Terima kasih! Ulasan tersimpan di browser ini.");
});
renderProducts();renderCart();loadReviews();
