require 'json'
require 'uri'

root = File.expand_path('../_site', __dir__)
chinese_pages = Dir["#{root}/**/*.html"].reject { |path| path.start_with?("#{root}/en/", "#{root}/zh-hant/") }
public_pages = chinese_pages.select { |path| File.read(path).include?('class="language-switch') }
abort 'Public page language switches are missing' unless public_pages.size >= 8

public_pages.each do |chinese|
  relative = chinese.delete_prefix("#{root}/")
  english = File.join(root, 'en', relative)
  abort "Missing English counterpart: #{relative}" unless File.file?(english)
  html = File.read(english)
  abort "Wrong language: #{relative}" unless html.include?('<html lang="en">')
  without_switch = html.gsub(/<a[^>]+data-language="(?:zh|zh-Hant)"[^>]*>.*?<\/a>/m, '')
  abort "Untranslated text: #{relative}" if without_switch.match?(/\p{Han}/)
  abort "Wrong title: #{relative}" unless html.match?(/<title>[^<]*Qifa Talk/)
  traditional = File.read(File.join(root, 'zh-hant', relative))
  abort "Wrong Traditional Chinese language: #{relative}" unless traditional.include?('<html lang="zh-Hant">')
  abort "Unconverted text: #{relative}" if traditional.match?(/启发说|西雅图|往期活动|近期活动|关于我们/)
  [File.read(chinese), traditional, html].each do |page|
    %w[zh-CN zh-Hant en].each do |lang|
      abort "Missing #{lang} alternate: #{relative}" unless page.include?(%Q(rel="alternate" hreflang="#{lang}"))
      abort "Missing #{lang} switch: #{relative}" unless page.match?(/<a [^>]*hreflang="#{lang}"/)
    end
    abort "Wrong selected language: #{relative}" unless page.scan(/<a [^>]*data-language=[^>]*aria-current="page"/).size == 1
  end
  [html, traditional].flat_map { |page| page.scan(/href="(\/[^"#?]*)/).flatten }.each do |target|
    next if target.start_with?('//')
    decoded = URI::DEFAULT_PARSER.unescape(target)
    path = File.join(root, decoded.delete_prefix('/'))
    path = File.join(path, 'index.html') if decoded.end_with?('/')
    abort "Broken link on #{relative}: #{target}" unless File.file?(path)
  end
end

home = File.read(File.join(root, 'en/index.html'))
chinese_home = File.read(File.join(root, 'index.html'))
featured_links = /<a href="([^"]+)" class="event-title-link"/
expected = chinese_home.scan(featured_links).flatten.map { |url| "/en#{url}" }
abort 'English homepage must feature the same events as Chinese' unless home.scan(featured_links).flatten == expected
chinese_cards = File.read(File.join(root, 'upcoming/index.html')).scan(/<a href="([^"]+)" class="card-btn"/).flatten
abort 'Chinese event lists must not contain translated duplicates' if chinese_cards.any? { |url| url.start_with?('/en/', '/zh-hant/') }
abort 'Tool status messages must be translated' unless File.read(File.join(root, 'en/timer/index.html')).include?('Time is up!') && File.read(File.join(root, 'en/handsup/index.html')).include?('Session not found. Check the code.')
traditional_home = File.read(File.join(root, 'zh-hant/index.html'))
expected = chinese_home.scan(featured_links).flatten.map { |url| "/zh-hant#{url}" }
abort 'Traditional homepage must feature the same events as Chinese' unless traditional_home.scan(featured_links).flatten == expected
edition = File.read(File.join(root, 'assets/newspaper/zh-hant/edition.js'))
%w[啟發說 西雅圖 近期活動 往期活動 關於我們 微信入群報名].each do |label|
  abort "Missing Traditional Chinese label: #{label}" unless edition.include?(label)
end
puts "PASS: #{public_pages.size} pages in three languages, language coverage, internal links, and tool labels"
