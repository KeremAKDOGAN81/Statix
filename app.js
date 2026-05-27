document.addEventListener("DOMContentLoaded", () => {
	// --- 1. GÜVENLİK DUVARI (KİMLİK KONTROLÜ) ---
	const token = localStorage.getItem("statix_auth_token");
	if (!token) {
		// Eğer kasada giriş anahtarı yoksa, onu anında login sayfasına geri postala!
		window.location.href = "index.html";
		return; // Güvenlik sağlanamadıysa aşağıdaki hiçbir kodu çalıştırma
	}

	// --- SEKME (TAB) GEÇİŞ SİSTEMİ ---
	// (Geri kalan kodların aynı şekilde buradan devam edecek...)

	// --- SEKME (TAB) GEÇİŞ SİSTEMİ ---
	const navTabs = document.querySelectorAll(".nav-tab");
	const viewSections = document.querySelectorAll(".view-section");

	navTabs.forEach((tab) => {
		tab.addEventListener("click", (e) => {
			e.preventDefault();
			const targetId = tab.id.replace("tab-", "view-");

			navTabs.forEach((t) => {
				t.classList.remove("bg-indigo-600", "text-white");
				t.classList.add("text-gray-400", "hover:bg-gray-900");
			});

			tab.classList.remove("text-gray-400", "hover:bg-gray-900");
			tab.classList.add("bg-indigo-600", "text-white");

			viewSections.forEach((section) => {
				section.classList.remove("block");
				section.classList.add("hidden");
			});

			document.getElementById(targetId).classList.remove("hidden");
			document.getElementById(targetId).classList.add("block");
		});
	});

	// --- DOSYA YÜKLEME VE SÜRÜKLE BIRAK SİSTEMİ ---
	const dropZone = document.querySelector(".border-dashed");
	const fileInput = document.createElement("input");

	fileInput.type = "file";
	fileInput.accept = ".csv, .xlsx, .xls";
	fileInput.className = "hidden";
	document.body.appendChild(fileInput);

	const selectButton = dropZone.querySelector("button");

	[dropZone, selectButton].forEach((element) => {
		element.addEventListener("click", (e) => {
			e.stopPropagation();
			fileInput.click();
		});
	});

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
				console.log("Statix Veri Seti:", jsonData);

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

				const etiketler = Object.keys(kategoriCiro);
				const degerler = Object.values(kategoriCiro);

				localStorage.setItem("statix_chart_data", JSON.stringify(kategoriCiro));

				if (window.statixChart) {
					window.statixChart.destroy();
				}

				const ctx = document
					.getElementById("statixSalesChart")
					.getContext("2d");
				window.statixChart = new Chart(ctx, {
					type: "bar",
					data: {
						labels: etiketler,
						datasets: [
							{
								label: "Toplam Ciro (₺)",
								data: degerler,
								backgroundColor: "rgba(79, 70, 229, 0.8)",
								borderColor: "rgba(79, 70, 229, 1)",
								borderWidth: 1,
								borderRadius: 6,
							},
						],
					},
					options: {
						responsive: true,
						maintainAspectRatio: false,
						plugins: {
							legend: { display: false },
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
								grid: { color: "rgba(255, 255, 255, 0.05)" },
								ticks: { color: "#9ca3af" },
							},
							x: {
								grid: { display: false },
								ticks: { color: "#9ca3af", font: { weight: "600" } },
							},
						},
					},
				});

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

						const eskiRapor = document.getElementById("statix-ai-report");
						if (eskiRapor) eskiRapor.remove();

						const reportBox = document.createElement("div");
						reportBox.id = "statix-ai-report";
						reportBox.className =
							"mt-8 bg-gray-900 border border-indigo-500 rounded-xl p-8 shadow-[0_0_15px_rgba(99,102,241,0.2)]";

						const formatliCevap = aiCevabi.replace(/\n/g, "<br>");

						localStorage.setItem("statix_ai_report", formatliCevap);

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

						const raporlarSekmesi = document.getElementById("view-raporlar");
						const bosMesaj = document.getElementById("bos-rapor-mesaji");
						if (bosMesaj) bosMesaj.remove();

						raporlarSekmesi.prepend(reportBox);

						setTimeout(() => {
							document.getElementById("tab-raporlar").click();
						}, 1000);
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

	// YENİ EKLENEN KISIM: Zaten DOMContentLoaded içindeyiz, tekrar event listener eklememize gerek yok.
	// Sadece fonksiyonu tanımlayıp hemen altında çağırıyoruz.
	function loadDashboardStats() {
		console.log("Dedektif: loadDashboardStats fonksiyonu tetiklendi!");

		// --- 1. VERİTABANINDAN ÖZET İSTATİSTİKLERİ ÇEK (Ciro, Kritik Stok vb.) ---
		fetch("http://localhost/statix/index.php/sales/get_dashboard_stats")
			.then((response) => response.json())
			.then((data) => {
				document.getElementById("monthly-revenue").innerText =
					data.monthly_revenue + " ₺";

				let criticalHTML = "";
				data.critical_stock.forEach((item) => {
					criticalHTML += `
                <div class="flex justify-between items-center border-b border-gray-700 py-2">
                    <span class="text-gray-300">${item.urun_adi}</span>
                    <span class="text-red-500 font-bold bg-red-500/10 px-2 py-1 rounded-md">${item.stok_miktari} Adet</span>
                </div>`;
				});
				document.getElementById("critical-stock-list").innerHTML = criticalHTML;

				let deadHTML = "";
				data.dead_stock.forEach((item) => {
					deadHTML += `
                <div class="flex justify-between items-center border-b border-gray-700 py-2">
                    <span class="text-gray-300">${item.urun_adi}</span>
                    <span class="text-yellow-500 font-bold bg-yellow-500/10 px-2 py-1 rounded-md">${item.stok_miktari} Adet</span>
                </div>`;
				});
				document.getElementById("dead-stock-list").innerHTML = deadHTML;
			})
			.catch((error) => console.error("Veri çekme hatası:", error));

		// --- 2. LOCALSTORAGE'DAN ESKİ GRAFİĞİ VE YAPAY ZEKA RAPORUNU KURTAR ---

		// Kasadan grafiğin ham verisini al
		const kayitliKategoriCiro = localStorage.getItem("statix_chart_data");
		if (kayitliKategoriCiro) {
			const kategoriCiro = JSON.parse(kayitliKategoriCiro);
			const etiketler = Object.keys(kategoriCiro);
			const degerler = Object.values(kategoriCiro);

			const ctx = document.getElementById("statixSalesChart").getContext("2d");
			if (window.statixChart) window.statixChart.destroy();

			window.statixChart = new Chart(ctx, {
				type: "bar",
				data: {
					labels: etiketler,
					datasets: [
						{
							label: "Toplam Ciro (₺)",
							data: degerler,
							backgroundColor: "rgba(79, 70, 229, 0.8)",
							borderColor: "rgba(79, 70, 229, 1)",
							borderWidth: 1,
							borderRadius: 6,
						},
					],
				},
				options: {
					responsive: true,
					maintainAspectRatio: false,
					plugins: { legend: { display: false } },
				},
			});
		}

		// Kasadan Yapay Zeka raporunu al
		const kayitliRapor = localStorage.getItem("statix_ai_report");
		if (kayitliRapor) {
			const raporlarSekmesi = document.getElementById("view-raporlar");
			const bosMesaj = document.getElementById("bos-rapor-mesaji");
			if (bosMesaj) bosMesaj.remove();

			const eskiRapor = document.getElementById("statix-ai-report");
			if (eskiRapor) eskiRapor.remove();

			const reportBox = document.createElement("div");
			reportBox.id = "statix-ai-report";
			reportBox.className =
				"mt-8 bg-gray-900 border border-indigo-500 rounded-xl p-8 shadow-[0_0_15px_rgba(99,102,241,0.2)]";

			reportBox.innerHTML = `
                <div class="flex items-center space-x-3 mb-6 border-b border-gray-800 pb-4">
                    <span class="text-3xl">🧠</span>
                    <h2 class="text-xl font-bold text-white">Statix Akıllı Strateji Raporu (Kaydedilmiş)</h2>
                </div>
                <div class="text-gray-300 leading-relaxed text-sm">
                    ${kayitliRapor}
                </div>
            `;
			raporlarSekmesi.prepend(reportBox);
		}
	}

	// Sayfa yüklendiğinde fonksiyonu çalıştır
	loadDashboardStats();

	// --- GÜVENLİ ÇIKIŞ İŞLEMİ ---
	const logoutBtn = document.getElementById("logoutBtn");
	if (logoutBtn) {
		logoutBtn.addEventListener("click", () => {
			// 1. Kasadaki anahtarı imha et
			localStorage.removeItem("statix_auth_token");
			// 2. Kapının dışına (Login sayfasına) yolla
			window.location.href = "index.html";
		});
	}
}); // <-- En baştaki parantezin kapanışı
