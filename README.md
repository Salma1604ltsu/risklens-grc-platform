# RiskLens GRC

FastAPI, PostgreSQL and React lab for tracking security risks, evidence and remediation. Use synthetic records in an isolated development environment.

## Local walkthrough

1. Start Docker and run `docker compose up --build` from the repository root. Check http://localhost:8000/health after PostgreSQL is ready.
2. In a separate terminal run `cd frontend`, `npm install` and `npm run dev`. The default API is http://localhost:8000. Set VITE_API_URL for another backend.
3. Register a test analyst. Open Assets, add a sample asset and note the generated ID. Use that ID in Risk Register with likelihood and impact from 1 to 5.
4. Create a remediation using the risk ID. Add an evidence reference, check your audit activity and refresh the dashboard. Evidence records store references, not file contents.
5. With a separately provisioned manager account, create compliance requirements and controls and review the risk and compliance report. Test the frontend build with `npm run build`.

## Access and scope

Self-registration creates analysts only. Analysts can add assets, risks, evidence and remediations. Managers and administrators also manage controls and requirements. Auditors, managers and admins can see reports and the broader audit log. Record creation is logged in the same transaction.

The UI supports creation, lists and filtering. Vendor management, editing existing records, deletion and full deployment testing remain outside this version. Do not use the development setup with real organizational data.

RiskLens is a defensive GRC application. It does not perform exploitation. Any security testing integrations will be restricted to systems for which the operator has explicit authorization.

## License

MIT

## Risk engine checks

From `backend`, run `python -m unittest discover -s tests -p test_risk_boundaries.py` to verify the 5 × 5 matrix, severity transitions and invalid values. These tests require only Python.
