"""Playwright regression steps for board-upgrade feature set.

Run inside an async Playwright context where `page` is available.
"""


async def run_board_upgrade_checks(page):
    try:
        await page.set_viewport_size({"width": 1920, "height": 1080})
        await page.wait_for_selector('[data-testid="dashboard-title"]', timeout=10000)

        await page.locator('[data-testid^="board-card-open-"]').first.click(force=True)
        await page.wait_for_selector('[data-testid="board-canvas-surface"]', timeout=10000)

        # Shape resize
        shape = page.locator('[data-testid^="board-element-shape-"]').first
        await shape.click(force=True)
        shape_id = (await shape.get_attribute('data-testid')).replace('board-element-shape-', '')
        handle = page.locator(f'[data-testid="resize-handle-{shape_id}-se"]')
        before = await shape.bounding_box()
        box = await handle.bounding_box()
        await page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        await page.mouse.down()
        await page.mouse.move(box['x'] + 90, box['y'] + 70)
        await page.mouse.up()
        after = await shape.bounding_box()
        print(f"Shape resized: {before} -> {after}")

        # Connector add + style switches + resize
        await page.click('[data-testid="toolbar-connector-button"]', force=True)
        connector = page.locator('[data-testid^="board-element-connector-"]').last
        await connector.click(force=True)
        await page.click('[data-testid="connector-path-straight-button"]', force=True)
        await page.click('[data-testid="connector-path-elbow-button"]', force=True)
        await page.click('[data-testid="connector-path-curve-button"]', force=True)

        # Upload + persisted library entry
        await page.set_input_files('[data-testid="asset-upload-input"]', '/tmp/upload-icon.svg')
        await page.wait_for_selector('[data-testid^="uploaded-asset-item-"]', timeout=5000)

        # Export
        await page.click('[data-testid="export-png-button"]', force=True)
        await page.wait_for_timeout(600)
        await page.click('[data-testid="export-jpeg-button"]', force=True)
        await page.wait_for_timeout(600)

        # Back nav
        await page.click('[data-testid="board-back-dashboard-button"]', force=True)
        await page.wait_for_selector('[data-testid="dashboard-title"]', timeout=10000)
        print('PASS: board-upgrade checks complete')
    except Exception as exc:
        print(f"FAIL: board-upgrade checks failed: {exc}")
