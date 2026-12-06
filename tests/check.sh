#!/usr/bin/env bash
# Текстовые проверки демо: PASS/FAIL по строке на требование, код 1 при любом FAIL.
# Поведение в браузере проверяет tests/demo.spec.js (npm run test:e2e).
cd "$(dirname "$0")/.." || exit 1
F=index.html
LANDING="https://sahonova-droid.github.io/trudny-pokupatel/"
fail=0
check() { if eval "$2" >/dev/null 2>&1; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
# Видимый текст: без <style>, <script>, комментариев и doctype.
visible() { perl -0777 -pe 's/<(style|script)\b.*?<\/\1>//gs; s/<!--.*?-->//gs; s/<!doctype[^>]*>//gi' $F; }

# --- Каркас ---
check "файл есть"                   '[ -f $F ]'
check "doctype"                     'grep -qi "<!doctype html>" $F'
check "lang=ru"                     'grep -q "<html lang=\"ru\">" $F'
check "viewport"                    'grep -q "name=\"viewport\"" $F'
check "цвета лендинга"              'grep -qi "\-\-accent: *#0F766E" $F && grep -qi "\-\-bg: *#FAF7F2" $F && grep -qi "\-\-text: *#1F2A44" $F'
check "кнопки не ниже 44px"         '[ $(grep -c "min-height: *44px" $F) -ge 2 ]'
check "перенос длинных слов"        'grep -q "overflow-wrap: *break-word" $F'
check "[hidden] сильнее display"    'grep -q "\[hidden\] *{ *display: *none *!important" $F'

# --- Содержание ---
check "кнопка «Начать разговор»"    'grep -q ">Начать разговор<" $F'
check "вводная про роль"            'grep -q "Вы менеджер салона. Покупатель выбрал матрас, дошёл до оформления и говорит…" $F'
check "подпись «Учебный сценарий»"  'grep -q "Учебный сценарий. Это пример, не готовое приложение и не настоящая оценка." $F'
check "разбор по ПУСК: 4 буквы"     'for l in "П — Присоединиться" "У — Уточнить" "С — Согласиться и назвать преимущество" "К — Корректировка"; do grep -q "$l" $F || exit 1; done'
check "пример фразы под ✗"          'grep -q "Можно было так: " $F'
check "кнопка «Пройти ещё раз»"     'grep -q ">Пройти ещё раз<" $F'
check "«Обсудить пилот» → #pilot"   'grep -q "href=\"${LANDING}#pilot\"[^>]*>Обсудить пилот<" $F'
check "пилот в той же вкладке"      '! grep -q "target=" $F'
check "строка без JavaScript"       'grep -q "Для примера нужен включённый JavaScript" $F'
check "ссылка на лендинг без JS"    'grep -Eq "id=\"nojs\".*href=\"${LANDING}\"" $F'

# --- Без внешних загрузок ---
check "нет внешних src"             '! grep -Eqi "src=\"(https?:)?//" $F'
check "внешние href только на лендинг" '! grep -Eo "href=\"(https?:)?//[^\"]+" $F | grep -v "href=\"${LANDING}"'
check "нет <link> на стили"         '! grep -qi "<link" $F'
check "нет @import и url(http)"     '! grep -Eq "@import|url\(.?(https?:)?//" $F'
check "нет внешних шрифтов"         '! grep -Eqi "fonts\.(googleapis|gstatic)|@font-face" $F'
check "нет fetch и XHR"             '! grep -Eq "fetch\(|XMLHttpRequest|sendBeacon|WebSocket" $F'

# --- Тон ---
check "нет восклицательных знаков в тексте" '! visible | grep -q "!"'
check "нет «!» в текстах сценария"  '! perl -0777 -ne "print \$1 while /(\x27[^\x27\n]*\x27)/g" $F | grep -q "!"'
check "нет «втюх…»"                 '! grep -qi "втюх" $F'
check "нет «на кассе»"              '! grep -qi "на кассе" $F'
check "на «вы», без «ты»"           '! visible | grep -Eqi "(^|[^а-яё])(ты|тебе|тебя|твой|твоя)([^а-яё]|$)"'

# --- Движение ---
check "учтён prefers-reduced-motion" 'grep -q "prefers-reduced-motion: reduce" $F && grep -q "prefers-reduced-motion: no-preference" $F'

exit $fail
