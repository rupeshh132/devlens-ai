-- V506: Expand Track 2 (Master in DevOps & Cloud Engineering) with Topics, Subtopics, Video Lectures, Detailed Study Notes, Practice Sets (MOCK_TEST), and Real-Time Capstone Brief

UPDATE module
SET order_index = 9
WHERE id = 'b0000000-0000-0000-0000-000000000012'
  AND course_id = 'a0000000-0000-0000-0000-000000000002';

INSERT INTO module (id, course_id, title, order_index, content_url, text_content, topic_group, subtopics_json, quiz_data, estimated_minutes, type)
VALUES
(
    'b0000000-0000-0000-0000-000000000007',
    'a0000000-0000-0000-0000-000000000002',
    'Linux Administration, Bash Automation & SSH/Firewall Security',
    1,
    'https://www.youtube.com/embed/s3ii48qYBxA',
    $md$# Linux System Administration & Security Hardening — Study Notes

## 1. Essential Production Debugging Commands
| Area | Commands | Purpose |
|---|---|---|
| Processes | `ps aux`, `htop`, `systemctl status nginx` | Inspect CPU/RAM & daemon health |
| Networking | `ss -tulpn`, `curl -I`, `dig`, `traceroute` | Check listening ports & DNS resolution |
| Logs & Disk | `journalctl -u app -f`, `df -h`, `du -sh *` | Stream systemd logs & catch full disks |

## 2. SSH & Firewall Hardening
- Disable root password login in `/etc/ssh/sshd_config`:
  - `PermitRootLogin no`
  - `PasswordAuthentication no`
- Configure UFW / iptables least-privilege rules (allow only ports `22`, `80`, `443`).
- Write safe Bash scripts with strict header:
```bash
#!/usr/bin/env bash
set -euo pipefail
```$md$,
    'Topic 1: Linux & Networking Foundations',
    $json$[
      {"title":"Process Lifecycle, systemd Services & journalctl","summary":"Manage background daemons, inspect failures, and tail logs cleanly.","videoUrl":"https://www.youtube.com/embed/s3ii48qYBxA","duration":"25m","keyTakeaways":["Use systemd unit restarts cleanly","Inspect journalctl -xe on boot failures"]},
      {"title":"Linux Permissions, SSH Keys & UFW Hardening","summary":"Lock down production VMs against brute-force attacks.","videoUrl":"https://www.youtube.com/embed/zRw0SKaK9s0","duration":"22m","keyTakeaways":["Enforce Ed25519 SSH keys","Follow 0600 private key permissions"]},
      {"title":"Bash Scripting & Socket Debugging (ss, curl, grep/awk)","summary":"Automate server health checks with strict Bash scripts.","videoUrl":"https://www.youtube.com/embed/tK9Oc6AEnR4","duration":"20m","keyTakeaways":["Always start scripts with set -euo pipefail","Diagnose port conflicts via ss -tulpn"]}
    ]$json$::jsonb,
    NULL,
    67,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000008',
    'a0000000-0000-0000-0000-000000000002',
    'Docker Multi-Stage Builds, Layer Caching & Container Security',
    2,
    'https://www.youtube.com/embed/fqMOX6JJhGo',
    $md$# Docker Containers in Production — Detailed Study Notes

## 1. Optimizing Layer Caching & Image Size
- Order `Dockerfile` instructions from **least frequently changed** (`COPY package*.json .`, `npm ci`) to **most frequently changed** (`COPY . .`).
- Use `.dockerignore` (`node_modules`, `.git`, `target`, `.env`) so build context stays tiny and secrets never leak into image layers.

## 2. Non-Root Runtime & Healthchecks
```dockerfile
FROM node:20-alpine
RUN addgroup -S app && adduser -S app -G app
USER app
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1
```
- Never run application processes as `root` inside containers.
- Scan container images with `trivy image <name>` in CI before pushing to registry.$md$,
    'Topic 2: Containerization with Docker',
    $json$[
      {"title":"Docker Architecture, Images, Layers & .dockerignore","summary":"Keep builds fast and reproducible by understanding Copy-on-Write layers.","videoUrl":"https://www.youtube.com/embed/fqMOX6JJhGo","duration":"28m","keyTakeaways":["Copy dependency manifests before app code","Always add .dockerignore"]},
      {"title":"Multi-Stage Dockerfiles & Non-Root Security","summary":"Shrink production images and eliminate unnecessary build compilers.","videoUrl":"https://www.youtube.com/embed/3c-iBn73dDE","duration":"24m","keyTakeaways":["Run containers as non-root UID","Scan images using Trivy"]},
      {"title":"Docker Compose Networking & Persistent Volumes","summary":"Wire multi-container local & staging topologies cleanly.","videoUrl":"https://www.youtube.com/embed/HG6yIjZapSA","duration":"22m","keyTakeaways":["Use named volumes for databases","Attach healthcheck conditions on depends_on"]}
    ]$json$::jsonb,
    NULL,
    74,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000009',
    'a0000000-0000-0000-0000-000000000002',
    'Kubernetes Orchestration: Pods, Deployments, Probes & Ingress',
    3,
    'https://www.youtube.com/embed/X48VuDVv0do',
    $md$# Kubernetes Production Architecture — Detailed Study Notes

## 1. Core Workloads & Self-Healing
- **Pod**: Smallest deployable unit (shared network namespace + volumes).
- **Deployment**: Manages ReplicaSets + zero-downtime `RollingUpdate` (`maxUnavailable`, `maxSurge`).
- **Probes**:
  - `readinessProbe`: Controls whether Service sends traffic to the Pod.
  - `livenessProbe`: Restarts deadlocked containers.

## 2. Config, Secrets & Traffic Routing
- Separate configuration (`ConfigMap`) and credentials (`Secret` / External Secrets Operator) from images.
- Expose internal pods via `ClusterIP` Services and route external HTTPS traffic through `Ingress` (Nginx / ALB) with TLS certificates (`cert-manager`).
- Always declare `resources.requests` and `resources.limits` for predictable Pod scheduling and HPA autoscaling.$md$,
    'Topic 3: Kubernetes Orchestration',
    $json$[
      {"title":"Kubernetes Control Plane, Pods & ReplicaSets","summary":"Understand kube-apiserver, etcd, scheduler, and kubelet orchestration.","videoUrl":"https://www.youtube.com/embed/X48VuDVv0do","duration":"32m","keyTakeaways":["Control plane vs Worker node components","Desired state reconciliation loop"]},
      {"title":"Deployments, Rolling Updates & Readiness/Liveness Probes","summary":"Guarantee zero-downtime releases and automatic recovery.","videoUrl":"https://www.youtube.com/embed/s_o8dwzRlu4","duration":"25m","keyTakeaways":["Configure both readinessProbe and livenessProbe","Set CPU/memory requests & limits"]},
      {"title":"Services, Ingress, ConfigMaps & Secrets","summary":"Route external HTTPS traffic cleanly to microservices.","videoUrl":"https://www.youtube.com/embed/80Ew_fsV4rM","duration":"24m","keyTakeaways":["ClusterIP vs LoadBalancer vs Ingress","Never bake secrets into images"]}
    ]$json$::jsonb,
    NULL,
    81,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000201',
    'a0000000-0000-0000-0000-000000000002',
    'Practice Set 1: Linux, Docker & Kubernetes Foundations',
    4,
    NULL,
    $md$# Mid-Track DevOps Practice Set: Linux, Containers & Kubernetes

Pass this 8-question assessment (`>= 60%`) to verify your skills across systemd debugging, Docker multi-stage caching, and Kubernetes self-healing before advancing to AWS & Terraform.$md$,
    'Practice Assessment 1',
    $json$[{"title":"Scenario Quiz: Containers, K8s Probes & Linux Security","summary":"8 production DevOps troubleshooting MCQs with detailed explanations.","videoUrl":"","duration":"15m","keyTakeaways":["Pass threshold: 60%","Immediate feedback per question"]}] $json$::jsonb,
    $json$
    {
      "title": "Practice Set 1: Linux, Docker & Kubernetes",
      "passingScore": 60,
      "questions": [
        {"id":"d1","question":"In Kubernetes, which probe prevents a newly started container from receiving user traffic until DB connections and caches finish initializing?","options":["livenessProbe","readinessProbe","startupHook","NetworkPolicy"],"correctIndex":1,"explanation":"readinessProbe removes the Pod IP from Service endpoints until the app reports ready, preventing 502 errors during startup."},
        {"id":"d2","question":"Why should `COPY package*.json ./` and `RUN npm ci` appear BEFORE `COPY . .` in a Dockerfile?","options":["Docker requires package.json alphabetically first","It preserves Docker layer cache for dependencies whenever only source code changes","It skips installing devDependencies automatically","It reduces container memory usage at runtime"],"correctIndex":1,"explanation":"Keeping stable dependency layers above volatile source code layers avoids re-downloading packages on every commit."},
        {"id":"d3","question":"Which bash option ensures a CI script exits immediately if any command or piped stage fails?","options":["set -x","set -euo pipefail","chmod +x","export SHELL=bash"],"correctIndex":1,"explanation":"`set -euo pipefail` exits on non-zero status (`-e`), undefined variables (`-u`), and pipe stage failures (`-o pipefail`)."},
        {"id":"d4","question":"Why should `.env` files and `.git` be listed inside `.dockerignore`?","options":["Docker refuses to run without `.dockerignore`","It prevents secret leaks into image layers and speeds up `docker build` context upload","It compresses the container kernel","It creates Kubernetes Secrets automatically"],"correctIndex":1,"explanation":"Excluding `.git` and `.env` avoids bloating build contexts and keeps sensitive keys out of cached Docker layers."},
        {"id":"d5","question":"Which command displays active TCP/UDP listening sockets and process IDs cleanly on modern Linux?","options":["df -h","ss -tulpn","journalctl -b","chmod 600"],"correctIndex":1,"explanation":"`ss -tulpn` lists TCP/UDP listening ports cleanly along with owning process names/PIDs."},
        {"id":"d6","question":"What happens when a Kubernetes Deployment performs a RollingUpdate without resource `requests` defined?","options":["The Pod runs on root node automatically","The scheduler cannot reliably balance memory/CPU pressure, risking OOMKills and eviction","Docker deletes old images","Ingress drops TLS traffic"],"correctIndex":1,"explanation":"Resource requests guide Kubernetes Pod placement cleanly and prevent node resource starvation."},
        {"id":"d7","question":"What is the primary security risk of omitting `USER nonroot` in a production container?","options":["Container logs do not print to stdout","An application compromise gives the attacker UID 0 (root) privileges inside the container namespace","Docker Compose refuses to network the container","Kubernetes ConfigMaps become read-only"],"correctIndex":1,"explanation":"Running as a non-root user limits blast radius under principle of least privilege."},
        {"id":"d8","question":"Which Kubernetes Service type is typically paired behind an Ingress controller for internal microservice pods?","options":["ClusterIP","ExternalName","HostNetwork","CronJob"],"correctIndex":0,"explanation":"Services of type `ClusterIP` expose internal pod endpoints cleanly to the cluster's Ingress controller."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0000-000000000010',
    'a0000000-0000-0000-0000-000000000002',
    'AWS Cloud Architecture: VPC Subnets, IAM & Managed Services',
    5,
    'https://www.youtube.com/embed/k1RI5locZE4',
    $md$# AWS Production Infrastructure — Detailed Study Notes

## 1. Secure VPC Network Topology
- **Public Subnets** (Internet Gateway route): Application Load Balancer (ALB) & NAT Gateway only.
- **Private Subnets** (No direct public IPs): ECS/EKS worker nodes, backend APIs, RDS PostgreSQL, ElastiCache Redis.

## 2. IAM Least-Privilege Principle
- **Never use static long-lived root AWS Access Keys** in EC2 or GitHub Actions.
- Attach **IAM Instance Profiles / IRSA** for pods and **OIDC Federation** for GitHub Actions -> AWS AssumeRole.
- Enable S3 Bucket Block Public Access + server-side encryption (SSE-S3 / KMS).$md$,
    'Topic 4: AWS Cloud Infrastructure',
    $json$[
      {"title":"VPC CIDR Planning, Public/Private Subnets & NAT Gateways","summary":"Isolate databases and compute inside private subnets cleanly.","videoUrl":"https://www.youtube.com/embed/k1RI5locZE4","duration":"28m","keyTakeaways":["Keep RDS inside private subnets","Place ALB in public subnets across 2+ AZs"]},
      {"title":"IAM Roles, Policies & OIDC Keyless Auth for CI/CD","summary":"Replace long-lived IAM keys with short-lived STS tokens.","videoUrl":"https://www.youtube.com/embed/Ul6FW4923jo","duration":"22m","keyTakeaways":["Avoid AdministratorAccess in app roles","Use OIDC trust policies for GitHub Actions"]},
      {"title":"S3, CloudFront CDN & RDS Multi-AZ Resilience","summary":"Serve frontend static bundles globally with high-availability Postgres.","videoUrl":"https://www.youtube.com/embed/Ia-UEYYR44s","duration":"24m","keyTakeaways":["Block direct public S3 ACLs behind CloudFront OAC","Enable automated RDS backups"]}
    ]$json$::jsonb,
    NULL,
    74,
    'VIDEO'
),
(
    'b0000000-0000-0000-0000-000000000011',
    'a0000000-0000-0000-0000-000000000002',
    'Terraform Infrastructure as Code & GitHub Actions CI/CD',
    6,
    'https://www.youtube.com/embed/SLB_c_ayRMo',
    $md$# Terraform IaC & GitHub Actions Pipelines — Detailed Study Notes

## 1. Terraform Remote State & Locking
- Store `terraform.tfstate` in a versioned, encrypted **S3 backend** with **DynamoDB state locking** (never commit `.tfstate` to Git!).
- Always run `terraform fmt`, `terraform validate`, and `terraform plan` on pull requests before `terraform apply` on merge.

## 2. End-to-End GitHub Actions Pipeline
1. **Lint & Test Stage**: Run unit tests + static checks on every PR.
2. **Container Build & Scan**: Build multi-stage Docker image, tag with Git commit SHA (`sha-abc1234`), scan with Trivy.
3. **Push & Deploy**: Push to GHCR/ECR and update Kubernetes / Helm / Cloud deployment (`argocd` or `kubectl set image`).$md$,
    'Topic 5: Terraform IaC & CI/CD Pipelines',
    $json$[
      {"title":"Terraform HCL Modules, Remote S3 State & Drift Detection","summary":"Manage reproducible multi-environment cloud infrastructure.","videoUrl":"https://www.youtube.com/embed/SLB_c_ayRMo","duration":"30m","keyTakeaways":["Use remote locked state backends","Parameterize environments with workspaces or tfvars"]},
      {"title":"GitHub Actions Workflows, Caching & Matrix Builds","summary":"Build fast CI pipelines running tests, Docker builds, and Trivy scans.","videoUrl":"https://www.youtube.com/embed/R8_veQiYBjI","duration":"26m","keyTakeaways":["Pin third-party actions by version/SHA","Fail builds on High/Critical vulnerabilities"]},
      {"title":"GitOps Deployment with ArgoCD & Helm Charts","summary":"Automate declarative Kubernetes rollouts from Git commits.","videoUrl":"https://www.youtube.com/embed/MeU5_k9ssrs","duration":"22m","keyTakeaways":["Use immutable SHA image tags","Support 1-click rollback via Git revert"]}
    ]$json$::jsonb,
    NULL,
    78,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000202',
    'a0000000-0000-0000-0000-000000000002',
    'Practice Set 2: AWS Security, Terraform State & GitOps CI/CD',
    7,
    NULL,
    $md$# Pre-Capstone Assessment: Cloud Security, Terraform & CI/CD

Complete this 8-question DevOps engineering quiz (`>= 60%`) to unlock your **Real-Time Multi-Cloud Kubernetes CI/CD Pipeline Capstone Project**.$md$,
    'Practice Assessment 2',
    $json$[{"title":"Cloud Security & Pipeline Readiness Check","summary":"8 scenario MCQs on IAM OIDC, Terraform remote state, and GitOps.","videoUrl":"","duration":"15m","keyTakeaways":["Unlocks Real-Time DevOps Capstone","Verify knowledge before production build"]}] $json$::jsonb,
    $json$
    {
      "title": "Practice Set 2: AWS, Terraform & CI/CD",
      "passingScore": 60,
      "questions": [
        {"id":"d9","question":"Why should `terraform.tfstate` NEVER be committed into a Git repository?","options":["Git only accepts JSON files under 1KB","State files contain plaintext infrastructure secrets/passwords and lack concurrent apply locking","Terraform deletes `.git` directories","AWS rejects Git repositories containing HCL"],"correctIndex":1,"explanation":"State files often contain sensitive outputs/credentials and require remote locked storage (e.g., S3 + DynamoDB) to prevent concurrent corruption."},
        {"id":"d10","question":"What is the safest way for GitHub Actions to authenticate with AWS for deploying resources?","options":["Paste root AWS Access Key ID & Secret into the YAML file","Use GitHub OIDC federation mapped to a least-privilege AWS IAM Role","Use SSH over port 22 with root password","Store keys inside frontend source code"],"correctIndex":1,"explanation":"OIDC issues short-lived temporary credentials per workflow run without storing static long-lived IAM keys."},
        {"id":"d11","question":"In a 2-tier AWS VPC architecture, where should an RDS PostgreSQL database reside?","options":["In a public subnet with 0.0.0.0/0 port 5432 open","Inside private subnets with Security Group allowing port 5432 ONLY from the backend Security Group","Directly on the Application Load Balancer","Inside an S3 bucket"],"correctIndex":1,"explanation":"Databases should never be directly exposed to the public internet; private subnets + Security Group chaining isolate access."},
        {"id":"d12","question":"Why is tagging production Docker images with `:latest` discouraged in Kubernetes GitOps?","options":["Docker does not allow `:latest` tags","`:latest` is mutable, breaking deterministic rollbacks and caching; always tag with immutable Git commit SHA","Kubernetes Pods reject `:latest` syntax","Terraform cannot parse colons"],"correctIndex":1,"explanation":"Immutable commit SHA tags guarantee exact traceability of what code version is deployed and enable reliable rollbacks."},
        {"id":"d13","question":"What does `terraform plan` accomplish before `terraform apply`?","options":["Deletes all existing cloud infrastructure","Computes an execution plan showing resources to create, modify, or destroy without applying changes","Pushes Docker images to Docker Hub","Generates TLS certificates"],"correctIndex":1,"explanation":"Reviewing `terraform plan` in PRs prevents accidental destruction of stateful databases or VPCs."},
        {"id":"d14","question":"Which tool integrates cleanly in CI to scan container images for known OS and library CVEs?","options":["Trivy","Prettier","Tailwind CSS","Flyway"],"correctIndex":0,"explanation":"Trivy scans container images, filesystems, and IaC manifests for CVEs and misconfigurations."},
        {"id":"d15","question":"How does ArgoCD detect drift between your Git repository manifests and the live Kubernetes cluster?","options":["By checking developer browser cookies","Continuously comparing live cluster state against declarative Helm/YAML manifests in Git","Running `npm run build` nightly","Rebooting EC2 nodes"],"correctIndex":1,"explanation":"ArgoCD runs a continuous GitOps reconciliation controller inside Kubernetes to detect and sync state drift."},
        {"id":"d16","question":"Before your DevOps Capstone earns Dual Certificates, what must you submit and verify?","options":["Only a screenshot of Docker Desktop","Both a public GitHub Repository URL (CI/CD + IaC + Helm/K8s) and a live Status/Dashboard deployment URL (e.g. Vercel)","A blank text file","Only local zip download"],"correctIndex":1,"explanation":"Admin verifies both the public GitHub repository and the live deployed status dashboard/app before issuing both credentials."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0000-000000000203',
    'a0000000-0000-0000-0000-000000000002',
    'Observability Stack (Prometheus, Grafana) & Capstone Architecture',
    8,
    'https://www.youtube.com/embed/h4Sl21AKiDg',
    $md$# Observability & DevOps Capstone Prep — Detailed Study Notes

## 1. The Three Pillars of Observability
- **Metrics (Prometheus + Grafana)**: Latency p95/p99, Error rate (5xx), Saturation (CPU/Memory/DB connections).
- **Logs (Loki / CloudWatch)**: Structured JSON logs correlated via `traceId` / `requestId`.
- **Traces (OpenTelemetry)**: End-to-end distributed latency breakdown across Gateway -> Service -> DB.

Complete this observability briefing to unlock your **Real-Time Multi-Cloud CI/CD Capstone Project Assignment**. $md$,
    'Topic 6: Observability & SRE',
    $json$[
      {"title":"Prometheus Scraping, PromQL & Grafana Dashboards","summary":"Monitor RED metrics (Rate, Errors, Duration) cleanly.","videoUrl":"https://www.youtube.com/embed/h4Sl21AKiDg","duration":"24m","keyTakeaways":["Alert on symptoms (error budget burn) not raw noise","Monitor p95 and p99 latencies"]},
      {"title":"Capstone Pipeline Walkthrough & Live Demo Dashboard Deployment","summary":"Publish an architecture & live pipeline status UI to Vercel cleanly.","videoUrl":"https://www.youtube.com/embed/R8_veQiYBjI","duration":"16m","keyTakeaways":["Expose live health/metrics dashboard on Vercel","Include Terraform + K8s + GitHub Actions in GitHub repo"]}
    ]$json$::jsonb,
    NULL,
    40,
    'VIDEO'
),
(
    'b0000000-0000-0000-0000-000000000012',
    'a0000000-0000-0000-0000-000000000002',
    'Real-Time Capstone Project: Automated Multi-Cloud Kubernetes CI/CD Pipeline',
    9,
    'https://github.com/devlens-ai/devops-k8s-cicd-starter',
    $md$# Real-Time Capstone Project Assigned: Automated CI/CD & Kubernetes Infrastructure Platform

All DevOps modules and practice checks are complete! Your **real-time DevOps & Cloud capstone project** is now allotted.

## Assigned Task Brief
Design, containerize, automate, and publish a production-grade **GitHub Actions + Docker + Kubernetes + Terraform CI/CD Infrastructure** paired with a **Live Deployment Status / Service Portal hosted on Vercel**.

### Mandatory Deliverables Checklist
1. **Multi-Stage Dockerfile + Compose:** Non-root production container builds with healthchecks.
2. **GitHub Actions Pipeline (`.github/workflows/`):** Automated tests, Trivy container scan, and SHA-tagged container registry push.
3. **Kubernetes + Terraform IaC:** Deployment/Service/Ingress/HPA YAML manifests (or Helm chart) + Terraform VPC/Cluster module cleanly structured.
4. **Live Hosted App / Pipeline Status Portal (Vercel) + Public GitHub Repo:** Deploy a live interactive frontend/status monitor on Vercel showing live service health & pipeline runs alongside your full GitHub repo.

### Admin Verification & Dual Credentials Rule
- Both **GitHub Repository URL** AND **Live Deployment (Vercel) URL** are **mandatory**.
- Once Admin verifies your code, pipeline workflows, IaC files, and live Vercel app, you receive **+100 XP** + **Course Completion Certificate** + **Virtual Internship Experience Certificate**.$md$,
    'Real-Time Capstone Allotment',
    $json$[{"title":"Milestone A: Docker + Terraform + K8s + GitHub Actions CI/CD","summary":"Commit tested IaC, Helm/K8s manifests, and passing GitHub Actions workflow.","videoUrl":"","duration":"120m","keyTakeaways":["Include passing CI badge in README","Ensure non-root Dockerfile & Trivy check"]},{"title":"Milestone B: Live Service/Status Portal on Vercel + Admin Review","summary":"Deploy live service frontend/status dashboard on Vercel and submit both links.","videoUrl":"","duration":"90m","keyTakeaways":["Both GitHub Repo and Live Vercel URL mandatory","Verify live endpoints load without errors"]}] $json$::jsonb,
    NULL,
    240,
    'PROJECT'
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    order_index = EXCLUDED.order_index,
    content_url = EXCLUDED.content_url,
    text_content = EXCLUDED.text_content,
    topic_group = EXCLUDED.topic_group,
    subtopics_json = EXCLUDED.subtopics_json,
    quiz_data = EXCLUDED.quiz_data,
    estimated_minutes = EXCLUDED.estimated_minutes,
    type = EXCLUDED.type;
