from app.auth import get_current_user, require_roles
from app.audit import write_audit
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db import get_db
from app.models import Asset, Risk
from app.risk.engine import calculate_risk
from app.schemas import AssetCreate, RiskCreate, RiskResponse

router = APIRouter(prefix="/api/v1", tags=["GRC"])


@router.post("/assets")
def create_asset(payload: AssetCreate, db: Session = Depends(get_db), user=Depends(require_roles("admin", "grc_manager", "analyst"))):
    asset = Asset(**payload.model_dump())
    db.add(asset)
    db.flush()
    write_audit(db, user, "create", type(asset).__name__, asset.id)
    db.refresh(asset)
    return asset


@router.get("/assets")
def list_assets(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(Asset).order_by(Asset.id.desc()).all()


@router.post("/risks", response_model=RiskResponse)
def create_risk(payload: RiskCreate, db: Session = Depends(get_db), user=Depends(require_roles("admin", "grc_manager", "analyst"))):
    if not db.get(Asset, payload.asset_id):
        raise HTTPException(status_code=404, detail="Asset not found")
    result = calculate_risk(payload.likelihood, payload.impact)
    risk = Risk(**payload.model_dump(), score=result["score"], severity=result["severity"])
    db.add(risk)
    db.flush()
    write_audit(db, user, "create", type(risk).__name__, risk.id)
    db.refresh(risk)
    return risk


@router.get("/risks", response_model=list[RiskResponse])
def list_risks(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(Risk).order_by(Risk.id.desc()).all()
