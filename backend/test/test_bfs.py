import pytest
from pipeline.bfs_traversal import bfs_traverse

def test_bfs_traversal_ortho_ward():
    """
    Test upward BFS traversal starting at Ortho Ward (HL-10-ORTHO-W)
    for org 'supra'.
    """
    org_id = "supra"
    entry_point = "HL-10-ORTHO-W"
    
    level_distances = bfs_traverse(entry_point, org_id)
    
    assert entry_point in level_distances
    assert level_distances[entry_point] == 0
    
    # Check parent levels
    assert "HL-08-ORTHO-GEN" in level_distances
    assert level_distances["HL-08-ORTHO-GEN"] == 1
    
    assert "HL-05-ORTHO" in level_distances
    assert level_distances["HL-05-ORTHO"] == 2
    
    assert "HL-03-CLIN" in level_distances
    assert level_distances["HL-03-CLIN"] == 3
    
    assert "HL-01" in level_distances
    assert level_distances["HL-01"] == 4
    
    print("BFS Traversal test passed! Reachable levels:", list(level_distances.keys()))
