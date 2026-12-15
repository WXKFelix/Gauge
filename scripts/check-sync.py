"""Test disposable accounts on a private loopback server with two independent browsers."""

import os, subprocess, tempfile, socket, time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    url = "http://127.0.0.1:" + str(port)
    env = dict(os.environ, PORT=str(port), BEARING_DB=os.path.join(tmp, "test.db"))
    token = subprocess.check_output(
        ["node", "server/index.mjs", "create"], env=env, text=True
    ).strip()
    server = subprocess.Popen(["node", "server/index.mjs"], env=env)
    try:
        for attempt in range(50):
            try:
                if urlopen(url + "/api/status").read() == b"BEARING-SYNC-1":
                    break
            except OSError:
                time.sleep(0.1)
        browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
        a = browser.new_page(viewport={"width": 390, "height": 844})
        b = browser.new_page(viewport={"width": 320, "height": 650})
        errors = []
        for page in [a, b]:
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.set_default_timeout(9000)
            page.goto(url)

        def click(page, text):
            page.get_by_role("button", name=text, exact=True).click()

        def fill(page, label, text):
            page.get_by_label(label, exact=True).fill(text)

        click(a, "首次使用或升级 · 创建本地空间")
        fill(a, "昵称或姓名", "测试")
        fill(a, "空间口令", "local-test")
        click(a, "创建并进入")
        a.locator(".starter").first.click()
        click(a, "标记完成")
        a.get_by_text("跨设备同步 · 手动").click()
        fill(a, "同步密钥", "a" * 64)
        fill(a, "同步备份口令", "password-test")
        fill(a, "确认同步口令", "password-test")
        click(a, "加密上传")
        a.get_by_text("同步密钥不正确。").wait_for()
        fill(a, "同步密钥", token)
        a.once("dialog", lambda d: d.accept())
        click(a, "加密上传")
        a.get_by_text("加密备份已上传", exact=False).wait_for()
        endpoint = url + "/api/snapshot"
        auth = {"Authorization": "Bearer " + token}
        snapshot = a.request.get(endpoint, headers=auth)
        assert snapshot.ok and snapshot.body().startswith(b"BEARING1")
        headers = {**auth, "If-Match": snapshot.headers["etag"]}
        assert b.request.put(endpoint, headers=headers, data=snapshot.body()).status == 204
        assert a.request.put(endpoint, headers=headers, data=snapshot.body()).status == 412
        assert a.request.delete(endpoint, headers=headers).status == 412
        print("PASS stale writes and stale deletions rejected")
        b.locator(".backup summary").click()
        b.get_by_label("从服务器恢复").click()
        fill(b, "同步密钥", token)
        fill(b, "解锁备份口令", "password-test")
        click(b, "验证并预览")
        fill(b, "新空间昵称", "恢复")
        fill(b, "新空间口令", "restore-test")
        fill(b, "再次输入新空间口令", "restore-test")
        click(b, "确认恢复并进入")
        b.get_by_text("已完成 · 撤销").wait_for()
        for label, value in [
            ("同步密钥", token),
            ("同步备份口令", "password-test"),
            ("确认同步口令", "password-test"),
        ]:
            fill(a, label, value)
        prompts = []

        def respond(dialog):
            prompts.append(dialog.message)
            if "覆盖" in dialog.message:
                dialog.dismiss()
            else:
                dialog.accept()

        a.on("dialog", respond)
        click(a, "加密上传")
        click(a, "删除服务端备份")
        a.get_by_text("服务端备份已删除。").wait_for()
        assert len(prompts) == 2 and "覆盖" in prompts[0] and "删除" in prompts[1]
        b.reload()
        b.get_by_text("已完成 · 撤销").wait_for()
        assert not errors, errors
        browser.close()
        print(
            "PASS encrypted upload, second context restore, wrong account, overwrite cancellation and server deletion"
        )
    finally:
        server.terminate()
        server.wait()
