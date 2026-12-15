# ساخت فایل نصب ویندوز Axiom

این مخزن شامل Workflow آماده GitHub Actions است. پس از قرار دادن سورس در یک GitHub repository و اجرای Workflow با نام **Build Axiom for Windows**، خروجی NSIS با نام `Axiom-Windows-Full-0.4.1` در بخش Artifacts همان اجرای Workflow قرار می‌گیرد.

## مراحل یک‌باره
1. یک repository در GitHub بسازید (Private مناسب‌تر است).
2. محتویات این پوشه را در ریشه repository بارگذاری کنید.
3. به زبانه Actions بروید و Workflow با نام **Build Axiom for Windows** را انتخاب کنید.
4. روی **Run workflow** کلیک کنید.
5. پس از پایان موفق، از بخش Artifacts فایل `Axiom-Windows-Full-0.4.1` را دریافت کنید؛ فایل داخل آن پسوند `.exe` دارد.

کامپایل روی Windows runner انجام می‌شود؛ سیستم شخصی شما نیاز به نصب Rust، Python، Node.js یا Visual Studio ندارد. فقط دانلود فایل نهایی لازم است. زمان ساخت ممکن است به علت نصب وابستگی‌های علمی Python زیاد باشد.

## نکته
این Workflow فقط خروجی Full را می‌سازد. ساخت موفق هنوز تا اجرای واقعی آن در GitHub Actions تأیید نشده است. اگر خطای ساخت رخ دهد، باید لاگ همان اجرا بررسی و اصلاح شود.
