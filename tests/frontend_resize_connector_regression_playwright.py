"""Frontend regression flow for resize-handle and connector behavior.

Run inside an async Playwright context with `page` available.
"""


async def run_frontend_resize_connector_regression(page):
    try:
        await page.set_viewport_size({"width": 1920, "height": 1080})
        await page.wait_for_selector('[data-testid="dashboard-title"]', timeout=12000)
        await page.locator('[data-testid^="board-card-open-"]').first.click(force=True)
        await page.wait_for_selector('[data-testid="board-canvas-surface"]', timeout=12000)
        print("Opened board")

        # Validate table top-handle resize reliability.
        table = page.locator('[data-testid^="board-element-table-"]').first
        await table.click(force=True)
        await page.wait_for_timeout(250)
        table_id = (await table.get_attribute('data-testid')).replace('board-element-table-', '')
        n_handle = page.locator(f'[data-testid="resize-handle-{table_id}-n"]')

        initial_height = await table.evaluate("el => parseFloat(el.style.height)")
        initial_top = await table.evaluate("el => parseFloat(el.style.top)")
        n_box = await n_handle.bounding_box()

        await page.mouse.move(n_box['x'] + n_box['width'] / 2, n_box['y'] + n_box['height'] / 2)
        await page.mouse.down()
        await page.mouse.move(n_box['x'] + n_box['width'] / 2, n_box['y'] - 120)
        await page.mouse.up()
        await page.wait_for_timeout(250)

        top_height = await table.evaluate("el => parseFloat(el.style.height)")
        top_y = await table.evaluate("el => parseFloat(el.style.top)")
        print(f"Table top resize check: h {initial_height}->{top_height}, y {initial_top}->{top_y}")

        # Validate connector path options are still functional.
        await page.click('[data-testid="toolbar-connector-button"]', force=True)
        await page.wait_for_timeout(250)
        connector = page.locator('[data-testid^="board-element-connector-"]').last
        await connector.click(force=True)
        await page.wait_for_timeout(250)
        connector_id = (await connector.get_attribute('data-testid')).replace('board-element-connector-', '')

        connector_path = page.locator(
            f'[data-testid="board-element-connector-{connector_id}"] svg path[stroke-width="3"]'
        ).first

        await page.click('[data-testid="connector-path-straight-button"]', force=True)
        await page.wait_for_timeout(150)
        d_straight = await connector_path.get_attribute('d')

        await page.click('[data-testid="connector-path-elbow-button"]', force=True)
        await page.wait_for_timeout(150)
        d_elbow = await connector_path.get_attribute('d')

        await page.click('[data-testid="connector-path-curve-button"]', force=True)
        await page.wait_for_timeout(150)
        d_curve = await connector_path.get_attribute('d')
        print(f"Connector paths: straight={d_straight}, elbow={d_elbow}, curve={d_curve}")

        # Required standardized error check.
        error_text = await page.evaluate("""() => {
        const errorElements = Array.from(document.querySelectorAll('.error, [class*="error"], [id*="error"]'));
        return errorElements.map(el => el.textContent).join(", ");
        }""")
        if error_text:
            print(f"Found error message: {error_text}")
        else:
            print("No error messages found on the page")

    except Exception as exc:
        print(f"FAIL: frontend regression script failed: {exc}")
