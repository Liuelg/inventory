# Leather Goods Sales & Post-Production Inventory Management System

A full-stack web application built to track finished goods inventory, post-production distribution, and daily sales operations for a leather products manufacturer.

> **Note:** To protect proprietary company data and security, the production codebase and live database remain private. This repository provides an architectural overview, feature breakdown, and sanitized previews of the system.

---

## Problem & Solution

**The Challenge:**
Managing finished leather goods across workshop storage, retail outlets, and distribution channels relied on manual tracking, leading to stock discrepancies, delayed sales visibility, and manual end-of-day reporting.

**The Solution:**
I designed, built, and self-hosted a centralized web platform that tracks finished products from post-production intake through distribution and final sale, paired with automated Telegram reporting and scheduled cloud backups.

---

## Key Features

* **Post-Production Stock Intake:** Logs newly finished leather goods (handbags, backpacks, duffle bags, and accessories) by SKU, category, batch, and variant.
* **Distribution & Transfer Tracking:** Monitors stock movement from central workshop storage to retail points and exhibition/distribution channels.
* **Sales & Order Recording:** Tracks completed sales, quantities, pricing, and remaining stock levels in real time.
* **Real-Time Telegram Sales Reporting:** Integrated Telegram Bot API webhook/notifications that automatically push instant sales alerts and daily summary reports to management.
* **Role-Based Access Control:** Separates permissions between workshop/inventory staff and operations management.
* **Automated Off-Site Backups:** Scheduled database snapshots synced automatically to cloud storage via `rclone` to prevent data loss.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Tailwind CSS, shadcn/ui |
| **Backend** | Node.js, Express.js (JavaScript) |
| **Database** | MongoDB |
| **Integrations** | Telegram Bot API (real-time notifications & summaries) |
| **Infrastructure & DevOps** | Linux (Ubuntu VPS), Docker, Docker Compose, Nginx (Reverse Proxy), Cloudflare, Rclone (Automated Backups) |

---

## System Architecture

```text
[Client Browser] 
       │
       ▼ (HTTPS)
[Cloudflare / Nginx Reverse Proxy]
       │
       ├──► [React Frontend Container]
       │
       └──► [Node.js / Express API Container]
                   │
                   ├──► [MongoDB Container] ──► [Cron + Rclone Cloud Backups]
                   │
                   └──► [Telegram Bot API] ───► [Management Sales Alerts]