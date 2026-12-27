FOOTER = File.read('_includes/site-brand-footer.html')
ABOUT_ZH = File.read('about.md')
ABOUT_EN = File.read('_translations/about/index.md')
LAYOUTS = %w[default home].to_h { |name| [name, File.read("_layouts/#{name}.html")] }

[FOOTER, ABOUT_ZH, ABOUT_EN].each do |source|
  abort 'Federal EIN / Charity ID is missing' unless source.include?('41-3373140')
  abort 'Official Washington State UBI is missing' unless source.include?('606 023 490')
  abort 'Remove postal addresses from the public registration details' if source.match?(/<address\b|实体地址|physical (?:street )?address|\bWA\s+\d{5}\b/i)
end

abort 'Chinese About page must identify the legal name' unless ABOUT_ZH.include?('法定名称 | QIFA TALK')
abort 'English About page must identify the legal name' unless ABOUT_EN.include?('Legal name | QIFA TALK')
abort 'Footer must identify 501(c)(3) status' unless FOOTER.include?('501(c)(3)')
abort 'Footer must identify the EIN as the Charity ID' unless FOOTER.include?('EIN / Charity ID')
abort 'English About page must label the number as a Washington State UBI' unless ABOUT_EN.include?('Washington State UBI')

LAYOUTS.each do |name, source|
  abort "#{name} layout must expose nonprofit details in the shared footer" unless source.include?('{% include site-brand-footer.html %}')
end

puts 'PASS: nonprofit registration details are visible site-wide and on both About pages'
