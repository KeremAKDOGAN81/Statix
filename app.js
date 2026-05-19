document.addEventListener("DOMContentLoaded", () => {
	// --- SEKME (TAB) GEÇİŞ SİSTEMİ ---
	const navTabs = document.querySelectorAll(".nav-tab");
	const viewSections = document.querySelectorAll(".view-section");

	navTabs.forEach((tab) => {
		tab.addEventListener("click", (e) => {
			e.preventDefault();

			// 1. Tıklanan sekmenin hedef ID'sini bul (Örn: tab-yukle -> view-yukle)
			const targetId = tab.id.replace("tab-", "view-");

			// 2. Tüm sekmelerden aktiflik (mor) stilini kaldır, gri yap
			navTabs.forEach((t) => {
				t.classList.remove("bg-indigo-600", "text-white");
				t.classList.add("text-gray-400", "hover:bg-gray-900");
			});

			// 3. Tıklanan sekmeyi aktif (mor) yap
			tab.classList.remove("text-gray-400", "hover:bg-gray-900");
			tab.classList.add("bg-indigo-600", "text-white");

			// 4. Tüm görünümleri (view) gizle
			viewSections.forEach((section) => {
				section.classList.remove("block");
				section.classList.add("hidden");
			});

			// 5. Sadece hedeflenen görünümü aç
			document.getElementById(targetId).classList.remove("hidden");
			document.getElementById(targetId).classList.add("block");
		});
	});

	// --- DOSYA YÜKLEME VE SÜRÜKLE BIRAK SİSTEMİ ---
	// DOM Elementlerini yakalayalım
	const dropZone = document.querySelector(".border-dashed");
	const fileInput = document.createElement("input");

	// Gizli bir file input oluşturalım ki tasarımdaki butona basınca tetiklenebilsin
	fileInput.type = "file";
	fileInput.accept = ".csv, .xlsx, .xls";
	fileInput.className = "hidden";
	document.body.appendChild(fileInput);

	// Butona tıklama veya sürükleme alanına tıklama olayları
	const selectButton = dropZone.querySelector("button");

	[dropZone, selectButton].forEach((element) => {
		element.addEventListener("click", (e) => {
			e.stopPropagation(); // Tetiklenmelerin çakışmasını engelle
			fileInput.click();
		});
	});

	// 1. SÜRÜKLEME OLAYLARI (DRAG & DROP)
	dropZone.addEventListener("dragover", (e) => {
		e.preventDefault();
		dropZone.classList.remove("border-gray-800");
		dropZone.classList.add("border-indigo-500", "bg-gray-900");
	});

	dropZone.addEventListener("dragleave", () => {
		dropZone.classList.remove("border-indigo-500", "bg-gray-900");
		dropZone.classList.add("border-gray-800");
	});

	dropZone.addEventListener("drop", (e) => {
		e.preventDefault();
		dropZone.classList.remove("border-indigo-500", "bg-gray-900");
		dropZone.classList.add("border-gray-800");

		const files = e.dataTransfer.files;
		if (files.length > 0) {
			handleFileValidation(files[0]);
		}
	});

	// 2. KLASİK SEÇİM OLAYI
	fileInput.addEventListener("change", (e) => {
		if (e.target.files.length > 0) {
			handleFileValidation(e.target.files[0]);
		}
	});

	function handleFileValidation(file) {
		const allowedExtensions = ["csv", "xlsx", "xls"];
		const fileExtension = file.name.split(".").pop().toLowerCase();

		if (!allowedExtensions.includes(fileExtension)) {
			alert(
				"Lütfen sadece Excel (.xlsx, .xls) veya CSV (.csv) dosyası yükleyin.",
			);
			return;
		}

		uploadFileSimulation(file);
	}

	function uploadFileSimulation(file) {
		const infoParagraph = dropZone.querySelector("p");
		const titleHeading = dropZone.querySelector("h3");
		const iconSpan = dropZone.querySelector("span");
		const actionButton = dropZone.querySelector("button");

		iconSpan.textContent = "⏳";
		titleHeading.textContent = "Veriler İşleniyor...";
		infoParagraph.innerHTML = `<strong class="text-indigo-400">${file.name}</strong> okunuyor, lütfen bekleyin.`;
		actionButton.classList.add("hidden");

		const reader = new FileReader();

		reader.onload = function (e) {
			try {
				const data = new Uint8Array(e.target.result);
				const workbook = XLSX.read(data, { type: "array" });
				const firstSheetName = workbook.SheetNames[0];
				const worksheet = workbook.Sheets[firstSheetName];
				const jsonData = XLSX.utils.sheet_to_json(worksheet, { raw: false });

				iconSpan.textContent = "✅";
				titleHeading.textContent = "Veriler Okundu!";
				infoParagraph.innerHTML = `Başarıyla <strong class="text-green-400">${jsonData.length} satır</strong> veri bulundu.`;
				// Veriyi konsola yazdır ki görebilelim!
				console.log("Statix Veri Seti:", jsonData);

				// --- VERİTABANINA (CODEIGNITER) KAYDETME İŞLEMİ ---
				fetch("http://localhost/statix/index.php/sales/save_data", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(jsonData),
				})
					.then((response) => response.json())
					.then((data) => {
						console.log("💾 Veritabanı Yanıtı:", data.message);
					})
					.catch((error) => {
						console.error("Veritabanına kaydedilirken hata oluştu:", error);
					});

				// --- GRAFİK (CHART.JS) ÇİZİM İŞLEMİ BAŞLIYOR ---

				// 1. Kategorilere göre ciroyu hesapla
				const kategoriCiro = {};
				jsonData.forEach((satir) => {
					const kategori = satir["Kategori"] || "Diğer";
					const tutar = parseFloat(satir["Toplam Tutar (TL)"] || 0);

					if (kategoriCiro[kategori]) {
						kategoriCiro[kategori] += tutar;
					} else {
						kategoriCiro[kategori] = tutar;
					}
				});

				// 2. Grafiğin X (Kategoriler) ve Y (Tutarlar) eksenlerini ayır
				const etiketler = Object.keys(kategoriCiro);
				const degerler = Object.values(kategoriCiro);

				// 3. Daha önceden çizilmiş bir grafik varsa onu sil (Üst üste binmemesi için)
				if (window.statixChart) {
					window.statixChart.destroy();
				}

				// 4. Grafiği Ekrana Çiz!
				const ctx = document
					.getElementById("statixSalesChart")
					.getContext("2d");
				window.statixChart = new Chart(ctx, {
					type: "bar", // Çubuk grafiği (İstersen 'pie' yazıp pasta grafik de yapabilirsin)
					data: {
						labels: etiketler,
						datasets: [
							{
								label: "Toplam Ciro (₺)",
								data: degerler,
								backgroundColor: "rgba(79, 70, 229, 0.8)", // Statix Moru
								borderColor: "rgba(79, 70, 229, 1)",
								borderWidth: 1,
								borderRadius: 6, // Çubukların köşelerini yumuşattık
							},
						],
					},
					options: {
						responsive: true,
						maintainAspectRatio: false,
						plugins: {
							legend: { display: false }, // Üstteki gereksiz etiketi gizle
							tooltip: {
								callbacks: {
									label: function (context) {
										return " ₺" + context.raw.toLocaleString("tr-TR");
									},
								},
							},
						},
						scales: {
							y: {
								beginAtZero: true,
								grid: { color: "rgba(255, 255, 255, 0.05)" }, // Karanlık temaya uygun hafif çizgiler
								ticks: { color: "#9ca3af" },
							},
							x: {
								grid: { display: false },
								ticks: { color: "#9ca3af", font: { weight: "600" } },
							},
						},
					},
				});
				// --- GRAFİK İŞLEMİ BİTTİ ---

				// --- YAPAY ZEKA (GROQ - LLAMA 3) ENTEGRASYONU BAŞLIYOR ---

				// YENİ ALDIĞIN ANAHTARI BURAYA YAPIŞTIR
				const GROQ_API_KEY = "";

				const prompt = `Sen "Statix" adında uzman bir veri analisti ve işletme danışmanısın. Amacın küçük işletme sahiplerine dükkanlarını büyütmeleri için net, anlaşılır ve esnaf dilinde tavsiyeler vermek. 
                
        Aşağıda sana JSON formatında bir dükkanın satış verilerini veriyorum. Bu verileri incele ve bana şu 3 başlıkta çok kısa, eyleme geçirilebilir tavsiyeler üret:
        1. Yoğun Saatler: Hangi saatlerde satışlar patlıyor? Personel planlaması için ne önerirsin?
        2. Ölü Stok: Hangi ürün hiç satmamış? Onu eritmek için nasıl bir kampanya yapılmalı?
        3. Birlikte Satış Fırsatı: Hangi ürünler aynı saatlerde çok satmış? Bunları yan yana koymak veya menü yapmak için bir fikir ver.
    
        İşte Satış Verileri:
        ${JSON.stringify(jsonData)}
    
        Lütfen cevabını gereksiz uzatmadan, doğrudan 3 madde halinde Türkçe ver.`;

				titleHeading.textContent = "Yapay Zeka Verileri Yorumluyor...";
				infoParagraph.innerHTML = `Statix AI, dükkanınızın stratejisini belirliyor 🧠`;
				iconSpan.textContent = "🤖";

				fetch("https://api.groq.com/openai/v1/chat/completions", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${GROQ_API_KEY}`,
					},
					body: JSON.stringify({
						model: "llama-3.3-70b-versatile",
						messages: [
							{
								role: "system",
								content:
									"Sen Statix adında uzman bir veri analistisin. Daima Türkçe cevap ver.",
							},
							{
								role: "user",
								content: prompt,
							},
						],
						temperature: 0.7,
					}),
				})
					.then(async (response) => {
						if (!response.ok) {
							const errorData = await response.json();
							throw new Error(
								errorData.error?.message || "Groq API ile bağlantı kurulamadı.",
							);
						}
						return response.json();
					})
					.then((aiData) => {
						const aiCevabi = aiData.choices[0].message.content;
						console.log("🤖 STATIX (GROQ) ANALİZİ:\n", aiCevabi);

						iconSpan.textContent = "✨";
						titleHeading.textContent = "Strateji Raporu Hazır!";
						infoParagraph.innerHTML = `<span class="text-green-400">Analiz tamamlandı. Raporlar sekmesine yönlendiriliyorsunuz.</span>`;

						// Raporu ekrana çizme ve yönlendirme
						const eskiRapor = document.getElementById("statix-ai-report");
						if (eskiRapor) eskiRapor.remove();

						const reportBox = document.createElement("div");
						reportBox.id = "statix-ai-report";
						reportBox.className =
							"mt-8 bg-gray-900 border border-indigo-500 rounded-xl p-8 shadow-[0_0_15px_rgba(99,102,241,0.2)]";

						const formatliCevap = aiCevabi.replace(/\n/g, "<br>");

						reportBox.innerHTML = `
                <div class="flex items-center space-x-3 mb-6 border-b border-gray-800 pb-4">
                    <span class="text-3xl">🧠</span>
                    <h2 class="text-xl font-bold text-white">Statix Akıllı Strateji Raporu</h2>
                </div>
                <div class="text-gray-300 leading-relaxed text-sm">
                    ${formatliCevap}
                </div>
                <div class="mt-6 pt-4 border-t border-gray-800 flex justify-end">
                    <button class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition">
                        📄 Raporu PDF Olarak Kaydet
                    </button>
                </div>
            `;

						// Kutuyu doğrudan "Statix Raporları" sekmesine yolla
						const raporlarSekmesi = document.getElementById("view-raporlar");
						const bosMesaj = document.getElementById("bos-rapor-mesaji");
						if (bosMesaj) bosMesaj.remove(); // "Henüz rapor yok" yazısını sil

						raporlarSekmesi.prepend(reportBox); // Yeni raporu en üste ekle

						// İşlem bitince kullanıcıyı otomatik olarak "Raporlar" sekmesine kaydır
						setTimeout(() => {
							document.getElementById("tab-raporlar").click();
						}, 1000); // Kullanıcı "Hazır" yazısını görsün diye 1 saniye bekletiyoruz
					})
					.catch((error) => {
						console.error("Yapay Zeka Hatası:", error);
						iconSpan.textContent = "❌";
						titleHeading.textContent = "Zeka Bağlantısı Koptu";
						infoParagraph.innerHTML = `<span class="text-red-400 text-sm">${error.message}</span>`;
					});
			} catch (error) {
				iconSpan.textContent = "❌";
				titleHeading.textContent = "Okuma Hatası";
				infoParagraph.innerHTML = `<span class="text-red-400">Dosya okunamadı. Formatın doğru olduğundan emin olun.</span>`;
				if (typeof actionButton !== "undefined") {
					actionButton.classList.remove("hidden");
					actionButton.textContent = "Tekrar Dene";
				}
				console.error(error);
			}
		};

		reader.readAsArrayBuffer(file);
	}
});
