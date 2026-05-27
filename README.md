# Statix - AI-Powered Store Analytics Dashboard

A modern, full-stack web application designed for small and medium-sized businesses (SMBs) to seamlessly analyze sales records, visualize financial trends, and generate automated retail optimization strategies powered by Artificial Intelligence.

## ✨ Project Overview

Statix transforms raw, complex sales data into actionable business intelligence. By simply uploading a daily or monthly sales spreadsheet, the system instantly processes the information, generates interactive visual reports, and consults an advanced AI model to provide strategic business advice—all while securely archiving the data in a relational database.

## 🚀 Key Features

- **Instant Data Parsing:** Drag and drop sales logs (.xlsx, .csv) to extract and process spreadsheet records directly inside the browser.
- **Interactive Visualization:** Dynamically compiles sales statistics into responsive, clean, category-wise revenue distribution charts.
- **AI Optimization Insights:** Integrates with cloud-based AI (Groq API) to generate immediate business advisory reports, focusing on dead inventory clearance, peak hour management, and high-margin product bundling.
- **Asynchronous Data Pipeline:** Transmits processed row batches directly into a MySQL database structure using clean JavaScript Fetch API channels without page reloads.
- **Modern SPA Layout:** Engineered as a high-performance, dark-themed responsive Single Page Application utilizing the Tailwind CSS framework.

## 🛠️ Tech Stack

- **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript (ES6+), SheetJS, Chart.js
- **Backend Architecture:** PHP (CodeIgniter 3 MVC Framework)
- **Database Layer:** MySQL Relational Database
- **AI Core:** Groq API Cloud

## 📂 Architecture & Flow

1. **Client-Side:** The user uploads a spreadsheet via the sleek UI. SheetJS parses the data instantly in the browser.
2. **Visualization & AI:** Chart.js renders the revenue graphs. Simultaneously, the core data is sent to the AI API to fetch strategic retail advice.
3. **Backend Storage:** The parsed data is sent asynchronously to the CodeIgniter 3 API endpoint, which securely validates and inserts the records into the database for future historical analysis.

## 👨‍💻 Author
**Kerem Akdoğan**

## 📝 License
This project is open-source software built strictly for educational, learning validation, and portfolio deployment purposes.
