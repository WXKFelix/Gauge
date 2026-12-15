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
    click("创建蓝图")
    widths()
    page.locator("[name=city]").fill("杭州")
    page.locator("[name=vision]").fill("陪孩子读书")
    page.locator(".today-card select").select_option("family")
    page.locator("[name=actual]").fill("3")
    page.locator("[name=target]").fill("8")
    click("保存蓝图")
    page.locator(".today-step p").wait_for()
    click("标记完成")
    click("＋ 添加目标")
    page.locator(".today-card select").select_option("study")
    page.locator("[name=actual]").fill("2")
    page.locator("[name=target]").fill("6")
    click("保存蓝图")
    click("标记完成")
    page.get_by_text("今日已完成 2 / 2").wait_for()
    page.get_by_text("已完成 · 撤销").last.click()
    page.locator(".week-budget summary").click()
    page.get_by_label("睡眠", exact=True).fill("56")
    page.get_by_label("其他固定安排").fill("100")
    page.get_by_text("超出 2 小时", exact=True).wait_for()
    click("保存时间安排")
    widths()
    page.reload()
    page.get_by_text("已完成 · 撤销").wait_for()
    click("记今天")
    click("身体健康")
    click("8")
    click("时间自由")
    click("4")
    page.get_by_label("时间自由权重").select_option("3")
    widths()
    page.locator(".journal textarea").fill("故事书")
    click("保存今日记录")
    click("退出")
    login("password2")
    page.get_by_text("创建蓝图", exact=True).wait_for()
    click("记今天")
    assert page.locator(".journal textarea").input_value() == ""
    click("退出")
    login("abcdefgh", False)
    page.get_by_text("陪孩子读书", exact=True).wait_for()
    click("记今天")
    assert page.locator(".journal textarea").input_value() == "故事书"
    page.get_by_text("今日", exact=True).first.click()
    page.locator(".weekly > details > summary").click()
    assert page.locator(".weekly > details > .weekly-stats b").all_inner_texts() == [
        "1",
        "1",
        "1",
    ]
    assert not page.locator("section.weekly blockquote").is_visible()
    page.get_by_text("重读这周", exact=False).click()
    page.locator("section.weekly blockquote").wait_for()
    click("上一周")
    page.get_by_text("回到本周").wait_for()
    click("下一周")
    click("上一周")
    click("回到本周")
    click("采用这条建议")
    page.get_by_label("下周想试试").fill("周二晚饭后读书")
    click("留给下周")
    page.get_by_text("起在今日页显示", exact=False).wait_for()
    widths()
    page.locator(".backup summary").click()

    def secrets(s):
        for n in ["secret", "repeat"]:
            page.locator("[name=" + n + "]").fill(s)

    secrets("backup-pass")
    with page.expect_download() as download:
        click("下载备份文件")
    dl = download.value
    backup = dl.path()
    assert "故事书".encode() not in open(backup, "rb").read()
    click("退出")
    page.locator(".backup summary").click()
    page.locator("[name=file]").set_input_files(backup)
    page.locator("[name=unlock]").fill("badpassword")
    click("验证并预览")
    page.get_by_text("备份口令不正确", exact=False).wait_for()
    page.locator("[name=unlock]").fill("backup-pass")
    click("验证并预览")
    click("重选文件")
    page.locator("[name=file]").set_input_files(backup)
    page.locator("[name=unlock]").fill("backup-pass")
    click("验证并预览")
    page.locator("[name=nickname]").fill("小林")
    secrets("abcdefgh")
    click("确认恢复并进入")
    page.get_by_text("该空间已存在", exact=False).wait_for()
    page.locator("[name=nickname]").fill("新设备")
    widths()
    click("确认恢复并进入")
    page.get_by_text("陪孩子读书", exact=True).wait_for()
    page.reload()
    page.get_by_text("已完成 · 撤销").wait_for()
    click("记今天")
    assert page.locator(".journal textarea").input_value() == "故事书"
    page.get_by_label("回顾指标").select_option("time")
    assert page.locator(".journal-chart span").last.inner_text() == "4"
    page.get_by_text("今日", exact=True).first.click()
    page.get_by_text("已记录 2 项 · 加权均分 5 / 10").wait_for()
    widths()
    page.locator(".week-budget summary").click()
    page.get_by_text("超出 2 小时", exact=True).wait_for()
    click("编辑学习成长")
    page.once("dialog", lambda d: d.accept())
    click("移除目标")
    page.get_by_text("今日已完成 1 / 1").wait_for()
    page.locator(".weekly > details > summary").click()
    assert page.get_by_label("下周想试试").input_value() == "周二晚饭后读书"
    click("取消安排")
    assert page.get_by_label("下周想试试").input_value() == ""
    assert not errors, errors
    print(
        "PASS: encrypted download, wrong pass rejection, conflict prevention, restore, reload"
    )
    b.close()
