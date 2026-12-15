from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 320, "height": 650})
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(10000)
    import os

    page.goto(os.environ.get("BEARING_URL", "http://127.0.0.1:4173"))

    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    def login(password, new=True):
        if new:
            click("首次使用或升级 · 创建本地空间")
        page.get_by_label("昵称或姓名").fill("小林")
        page.get_by_label("空间口令").fill(password)
        click("创建并进入" if new else "进入 BEARING")

    def widths():
        for w in (320, 390, 1024):
            page.set_viewport_size({"width": w, "height": 650})
            assert page.evaluate("document.documentElement.scrollWidth") == w

    import json

    def summary(text):
        page.locator("summary").filter(has_text=text).first.click()

    def tab(id):
        page.locator("#tab-" + id).click()

    page.evaluate("async () => {await navigator.serviceWorker.ready}")
    click("进入 BEARING")
    page.get_by_role("alert").wait_for()
    click("首次使用或升级 · 创建本地空间")
    click("进入已有空间")
    page.evaluate(
        """localStorage.setItem('quantified-life:journal:v1:小林', JSON.stringify([{date:'2020-01-01',note:'旧日记'}]))"""
    )
    for i in range(3):
        click("首次使用或升级 · 创建本地空间")
        if i == 0:
            page.locator(".login-form input[type=checkbox]").click()
        page.get_by_label("昵称或姓名").fill("小林")
        page.get_by_label("空间口令").fill("temporary" + str(i))
        click("创建并进入")
        if i == 0:
            click("先记下今天")
            summary("全部记录")
            page.get_by_text("旧日记", exact=True).wait_for()
            tab("home")
        page.locator(".starter").nth(i).click()
        click("标记完成")
        click("已完成 · 撤销")
        click("编辑画像与蓝图")
        click("取消")
        if i < 2:
            click("退出")
    click("记下感受")
    page.locator(".journal textarea").fill("一起散步")
    click("保存今日记录")
    tab("home")
    summary("月报与年度回忆")
    summary("查看回忆")
    page.locator(".tool-card blockquote").wait_for()
    click("切换年报")
    summary("查看回忆")
    click("切换月报")
    widths()
    page.context.set_offline(True)
    page.reload()
    page.get_by_text("标记完成").wait_for()
    click("标记完成")
    page.context.set_offline(False)
    page.reload()
    page.get_by_text("已完成 · 撤销").wait_for()
    summary("隐私与数据管理")
    page.once("dialog", lambda d: d.dismiss())
    click("导出完整 JSON")
    for name in ["导出完整 JSON", "导出日记 CSV"]:
        page.once("dialog", lambda d: d.accept())
        with page.expect_download() as evt:
            click(name)
        content = evt.value.path().read_text(encoding="utf-8-sig")
        assert "一起散步" in content and "temporary2" not in content
        if name.endswith("JSON"):
            assert len(json.loads(content)["journal"]) == 1
    page.once("dialog", lambda d: d.dismiss())
    click("清除当前空间")
    page.once("dialog", lambda d: d.accept("删除当前空间"))
    click("清除当前空间")
    login("temporary2", False)
    page.get_by_text("本机未找到", exact=False).wait_for()
    login("temporary0", False)
    page.locator(".today-step").wait_for()
    assert not errors, errors
    print(
        "PASS migration, starters, month and year, offline, data export, deletion and space isolation"
    )
    b.close()
