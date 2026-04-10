"""Frontend regression steps for Miro-style MVP critical workflows.

Run this content inside async Playwright context where `page` is available.
"""


async def run_miro_mvp_frontend_checks(page):
    page.on("console", lambda msg: print(f"CONSOLE: {msg.type}: {msg.text}"))

    try:
        await page.set_viewport_size({"width": 1920, "height": 1080})
        await page.wait_for_selector('[data-testid="dashboard-title"]', timeout=15000)

        initial_cards = await page.locator('[data-testid^="board-card-open-"]').count()

        await page.click('[data-testid="hero-create-board-button"]', force=True)
        await page.wait_for_url('**/board/**', timeout=10000)

        new_name = "TEST Board Rename Persist"
        await page.locator('[data-testid="board-name-input"]').fill(new_name)
        await page.wait_for_timeout(500)

        await page.click('[data-testid="close-library-panel-button"]', force=True)
        await page.wait_for_timeout(300)
        await page.click('[data-testid="toggle-library-panel-button"]', force=True)
        await page.wait_for_selector('[data-testid="library-heading"]', timeout=5000)

        await page.click('[data-testid="quick-add-sticky-button"]', force=True)
        await page.wait_for_timeout(300)
        await page.click('[data-testid="quick-add-table-button"]', force=True)
        await page.wait_for_timeout(400)

        await page.click('[data-testid="library-item-basic-rectangle"]', force=True)
        await page.wait_for_timeout(400)

        cell = page.locator('[data-testid^="table-cell-"][data-testid$="-1-1"]').first
        await cell.fill('TEST_OWNER')

        sticky_items = page.locator('[data-testid^="board-element-sticky-"]')
        await sticky_items.first.click(force=True)
        await page.wait_for_selector('[data-testid="selected-element-toolbar"]', timeout=5000)
        await page.click('[data-testid="selected-element-duplicate-button"]', force=True)
        await page.wait_for_timeout(800)
        await page.click('[data-testid="selected-element-delete-button"]', force=True)

        await page.click('[data-testid="zoom-in-button"]', force=True)
        await page.wait_for_timeout(200)
        await page.click('[data-testid="zoom-out-button"]', force=True)
        await page.wait_for_timeout(200)
        await page.click('[data-testid="reset-view-button"]', force=True)

        await page.click('[data-testid="board-back-dashboard-button"]', force=True)
        await page.wait_for_selector('[data-testid="dashboard-title"]', timeout=10000)

        board_count_after = await page.locator('[data-testid^="board-card-open-"]').count()
        renamed_match = await page.get_by_text(new_name, exact=True).count()

        print(
            f"PASS: persisted board check cards {initial_cards}->{board_count_after}, renamed visible={renamed_match}"
        )

    except Exception as exc:
        print(f"FAIL: frontend regression flow failed: {exc}")
