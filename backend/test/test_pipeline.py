import pytest
from models.user import User
from pipeline.db import get_supabase
from pipeline.permission_compiler import compile_permissions
from pipeline.entry_point_resolver import resolve_entry_point
from pipeline.bfs_traversal import bfs_traverse
from pipeline.zone2_injector import inject_zone2
from pipeline.five_check_filter import execute_sequential_filter
from pipeline.candidate_assembler import assemble_candidates


def fetch_user(user_id: str) -> User:
    supabase = get_supabase()
    res = supabase.table("users").select("*").eq("id", user_id).execute()
    assert res.data, f"User {user_id} not found"
    d = res.data[0]
    if d.get("compliance_clearance") is None:
        d["compliance_clearance"] = []
    return User(**d)


def run_full_pipeline(user: User):
    perms = compile_permissions(user)
    entry = resolve_entry_point(user)
    bfs = bfs_traverse(entry, user.org_id)
    bfs_z2 = inject_zone2(bfs, user.org_id)
    nodes, funnel, timings = execute_sequential_filter(bfs_z2, user, perms, 0.7)
    candidates = assemble_candidates(nodes, bfs_z2)
    return entry, perms, bfs_z2, funnel, candidates


def test_admin_sees_all():
    """Admin Suresh should see MNPI/CONFIDENTIAL nodes (he has all clearances)."""
    user = fetch_user("U-SURESH")
    entry, perms, bfs_z2, funnel, candidates = run_full_pipeline(user)

    # Admin can read/write all levels
    for level in range(1, 13):
        assert perms[level]["can_read"] is True
        assert perms[level]["can_write"] is True

    # Admin should have the highest candidate count
    assert funnel["post_compliance"] == funnel["post_isolation"]  # no tags filtered
    print(f"\nAdmin Suresh funnel: {funnel}")


def test_nurse_priya_restricted():
    """Nurse Priya (Viewer, ceiling=10) should not see L1-L9 nodes or MNPI nodes."""
    user = fetch_user("U-PRIYA")
    entry, perms, bfs_z2, funnel, candidates = run_full_pipeline(user)

    # Viewer: only read levels >= 10
    assert perms[10]["can_read"] is True
    assert perms[9]["can_read"] is False
    assert perms[1]["can_read"] is False

    # No write access
    for level in range(1, 13):
        assert perms[level]["can_write"] is False

    # Nurse Priya should have fewer candidates than Admin
    print(f"\nNurse Priya funnel: {funnel}")
    assert funnel["post_permission"] < funnel["post_compliance"]


def test_hod_vikram_reads_all_writes_dept():
    """Dr. Vikram (HOD, ceiling=4) reads everything, writes levels >=4."""
    user = fetch_user("U-VIKRAM")
    _, perms, _, funnel, _ = run_full_pipeline(user)

    # HOD reads all
    for level in range(1, 13):
        assert perms[level]["can_read"] is True

    # Writes levels >= 4
    assert perms[4]["can_write"] is True
    assert perms[3]["can_write"] is False
    assert perms[1]["can_write"] is False
    print(f"\nDr. Vikram (HOD) funnel: {funnel}")


def test_funnel_counts_monotonically_decrease():
    """Each check's output count must be <= previous check's output count."""
    for uid in ["U-PRIYA", "U-VIKRAM", "U-ANANYA", "U-SURESH", "U-RAVI"]:
        user = fetch_user(uid)
        _, _, _, funnel, _ = run_full_pipeline(user)
        counts = [
            funnel["start"],
            funnel["post_isolation"],
            funnel["post_compliance"],
            funnel["post_permission"],
            funnel["post_temporal"],
            funnel["post_derivability"],
        ]
        for i in range(1, len(counts)):
            assert counts[i] <= counts[i - 1], (
                f"[{uid}] Count increased at step {i}: {counts[i-1]} -> {counts[i]}"
            )
        print(f"\n{uid} funnel: {counts}")
