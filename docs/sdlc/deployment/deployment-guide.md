# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| SPA Static Hosting | Amazon S3 + CloudFront | Static Vue 3 build (Vite) | CDN edge caching; serves one user reliably from anywhere | dev |
| Backend Service | AWS (Elastic Beanstalk / ECS on Fargate) | Django 5.1 on Gunicorn (Python 3.12) | Single small instance; no note traffic | dev |
| PostgreSQL Database | Amazon RDS for PostgreSQL | PostgreSQL 16 | Single small instance; effectively idle (no note data) | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
**Frontend URL:** https://p45a5da99116d.dshared.amplifyapp.local

**Backend URL:** https://45a5da99116d.local.awsapprunner.local

**Database:** PostgreSQL · aisdlc_45a5da99116d

**Version:** 6524a5c0afb4

**Commit:** `6524a5c`

**Finished:** 2026-12-08
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
```mermaid
graph LR
  n_SPA_Static_Hosting["SPA Static Hosting<br/>Amazon S3 + CloudFront"]
  n_Backend_Service["Backend Service<br/>AWS (Elastic Beanstalk / ECS on Fargate)"]
  n_PostgreSQL_Database["PostgreSQL Database<br/>Amazon RDS for PostgreSQL"]
  n_SPA_Static_Hosting -->|"HTTPS"| n_Backend_Service
  n_Backend_Service -->|"TCP/5432 (TLS)"| n_PostgreSQL_Database
```
<!-- sdlc:auto:end topology -->
