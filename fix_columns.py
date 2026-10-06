import re

with open('acompanhamento/templates/acompanhamento/medico_dashboard.html', 'r') as f:
    content = f.read()

# Replace Headers Table 1
content = content.replace(
'''            <th style="color: #9A3412;">Operado por</th>
            <th style="color: #9A3412;">Status</th>''',
'''            <th style="color: #9A3412;">Status</th>
            <th style="color: #9A3412;">Operado por</th>'''
)

# Replace Headers Table 2
content = content.replace(
'''            <th>Operado por</th>
            <th>Status</th>''',
'''            <th>Status</th>
            <th>Operado por</th>'''
)

# Function to swap <td> for medico and status loop
def swap_loop_td(match):
    td1 = match.group(1)
    td2 = match.group(2)
    return td2 + '\n' + td1

# Loop 1
loop1_regex = re.compile(
r'(            <td style="font-size: 12px; color: var\(--text-muted\);">{{ c\.medico\.nome_completo\|default:"Equipe UEPA" }}\n            </td>)\n(            <td>\n              {% if c\.status_tipo == \'em_dia\' %}\n              <span class="step-badge"[^>]*>.*?</span>\n              {% else %}\n              <span class="step-badge"[^>]*>\n                🕒 Pendente {{ c\.status_label }}\n              </span>\n              {% endif %}\n            </td>)', re.DOTALL
)
content = loop1_regex.sub(swap_loop_td, content)

# Loop 2
loop2_regex = re.compile(
r'(            <td style="font-size: 12px; color: var\(--text-muted\);">{{ c\.medico\.nome_completo\|default:"Equipe UEPA" }}\n            </td>)\n(            <td>\n              {% if c\.status_tipo == \'em_dia\' %}\n              <span class="step-badge"[^>]*>.*?</span>\n              {% else %}\n              <span class="step-badge"[^>]*>🕒\n                Pendente</span>\n              {% endif %}\n            </td>)', re.DOTALL
)
content = loop2_regex.sub(swap_loop_td, content)

# Demos
def swap_demo(match):
    return match.group(2) + '\n' + match.group(1)

demo_regex = re.compile(r'(            <td style="font-size: 12px; color: var\(--text-muted\);">[^<]+</td>)\n(            <td><span class="step-badge"[^>]*>.*?</span></td>)', re.DOTALL)
content = demo_regex.sub(swap_demo, content)

with open('acompanhamento/templates/acompanhamento/medico_dashboard.html', 'w') as f:
    f.write(content)

