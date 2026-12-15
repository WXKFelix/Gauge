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
        page.set_viewport_size({"width": 320, "height": 650})

    login("abcdefgh")

    def tab(id):
        page.locator("#tab-" + id).click()
        assert page.locator("#panel-" + id).is_visible()

    def summary(text):
        page.locator("summary").filter(has_text=text).first.click()

    def accept():
        page.once("dialog", lambda d: d.accept())

    def cancel():
        page.once("dialog", lambda d: d.dismiss())

    def field(key, value):
        page.locator('[name="' + key + '"]:visible').fill(str(value))

    def label(text, value):
        page.get_by_label(text, exact=True).fill(str(value))

    def visible(text):
        page.get_by_text(text, exact=False).filter(visible=True).first.wait_for()

    def log(text):
        assert not errors, errors
        print(text, flush=True)

    tab("journey")
    page.locator(".journey-pin").click()
    field("label", "杭州")
    field("from", 2000)
    field("to", 1999)
    click("保存坐标")
    visible("结束年份不能早于")
    field("to", 2018)
    field("memory", "第一次骑车")
    page.locator(".earth.pick").click()
    label("纬度", 30.27)
    label("经度", 120.15)
    click("保存坐标")
    click("定位 杭州")
    assert page.locator("[name=memory]").input_value() == "第一次骑车"
    click("取消")
    page.get_by_placeholder("添加 B/D 点名称…").fill("巴黎")
    click("添加坐标")
    page.locator("[name=kind]").select_option("planned")
    label("纬度", 48.85)
    click("保存坐标")
    visible("经纬度需要一起填写")
    label("经度", 2.35)
    field("from", 2030)
    click("保存坐标")
    click("标记一生主要在 A")
    assert page.locator(".journey-pin").count() == 2
    click("取消「主要在 A」")
    widths()
    page.reload()
    tab("journey")
    click("定位 巴黎")
    page.locator("[name=kind]").select_option("visited")
    click("保存坐标")
    click("定位 巴黎")
    cancel()
    click("删除坐标")
    accept()
    click("删除坐标")
    assert page.locator(".journey-pin").count() == 1
    log("PASS map and place lifecycle")
    tab("navigator")
    summary("季度目标")
    for i in range(3):
        field("title", "季度目标" + str(i))
        page.locator("[name=factor]").select_option(str(i))
        page.locator("[name=priority]").select_option(str(i + 1))
        click("添加季度目标")
    for slider in page.locator(".objective input").all():
        slider.click()
        slider.press("ArrowRight")
    click("应用目标权重")
    visible("17 ∶ 33 ∶ 50")
    widths()
    accept()
    page.get_by_text("删除目标", exact=True).last.click()
    assert page.locator(".objective").count() == 2
    click("前往节点")
    summary("人生决策模拟器")
    for scenario in ["换工作", "换城市", "离职休整"]:
        click(scenario)
        click("比较两个方案")
        page.locator(".decision-result").wait_for()
        if scenario == "换工作":
            visible("多占用 77 小时")
            field("nexthours", 24)
            click("比较两个方案")
            visible("不能超过 24")
            field("nexthours", 10)
            click("比较两个方案")
        click("存入决策档案")
        widths()
    page.locator("#panel-nodes .tool-card .today-line button").first.click()
    assert page.locator("[name=title]:visible").input_value() == "离职休整"
    accept()
    page.get_by_text("删除档案").last.click()
    summary("人生决策模拟器")
    log("PASS quarterly goals, decision simulator and archives")
    summary("自主选择")
    for topic in ["重要关系", "身心负荷"]:
        click(topic)
        for feedback in ["有帮助", "暂不采纳"]:
            page.locator(".advisor-panel .tool-card").get_by_text(
                feedback, exact=True
            ).first.click()
        click(topic)
    summary("自主选择")
    page.locator(".advisor-activate").first.click()
    page.locator(".navigator-task input").first.click()
    page.reload()
    tab("nodes")
    page.locator(".advisor-activate").first.click()
    assert page.locator(".navigator-task input:checked").count() == 1
    tab("home")
    summary("仪表与节点建议")
    click("继续领航")
    tab("home")
    click("节点方案")
    cancel()
    page.locator(".advisor-activate").last.click()
    accept()
    page.locator(".advisor-activate").last.click()
    while page.locator(".navigator-task input:not(:checked)").count():
        page.locator(".navigator-task input:not(:checked)").first.click()
    visible("本轮已完成")
    page.locator(".navigator-task input").first.click()
    cancel()
    click("结束本轮领航")
    accept()
    click("结束本轮领航")
    tab("home")
    click("打开领航")
    log("PASS advice, navigation and progress after reload")
    tab("metrics")
    summary("选择显示的仪表")
    controls = page.locator("#panel-metrics .tool-card input[type=checkbox]").all()
    assert len(controls) == 6
    for control in controls:
        control.click()
        assert not control.is_checked()
        control.click()
        assert control.is_checked()
    summary("调整意义分权重")
    for control in page.locator("#panel-metrics input[type=range]").all():
        control.click()
        control.press("ArrowRight")
    click("恢复默认权重")
    label("年龄", 85)
    visible("高龄生活")
    for age in [18, 23, 30, 40, 60]:
        label("年龄", age)
        tab("nodes")
        assert page.locator(".advisor-activate:visible").count() >= 2
        widths()
        tab("metrics")
    label("年龄", 30)
    page.locator(".metric-sliders-list input").nth(0).press("Home")
    page.locator(".metric-sliders-list input").nth(1).press("End")
    tab("nodes")
    visible("状态预警")
    tab("home")
    for chip in page.locator(".focus-chip").all():
        chip.click()
        chip.click()
    click("选择自评维度")
    summary("分数怎么算")
    for i, dimension in enumerate(page.locator(".dim-options button").all()):
        dimension.click()
        page.locator(".dim-scale button").nth(i).click()
        page.locator(".dim-weight select").select_option(str(i % 3 + 1))
    for score in [8, 9, 10]:
        page.locator(".dim-scale button").nth(score).click()
    click("清除此项")
    page.locator(".journal-check input").click()
    click("保存今日记录")
    tab("home")
    click("调整今日自评")
    page.locator(".journal textarea").fill("今天")
    click("更新今日记录")
    for option in page.locator(".journal-header option").all():
        page.get_by_label("回顾指标").select_option(option.get_attribute("value"))
    summary("全部记录")
    widths()
    cancel()
    page.locator(".journal article button").click()
    accept()
    page.locator(".journal article button").click()
    visible("记录已删除")
    log("PASS ages, sliders, weights, eight dimensions and journal")
    b.close()
